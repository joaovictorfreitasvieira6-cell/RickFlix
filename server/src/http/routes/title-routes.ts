import type { FastifyPluginAsync, FastifyRequest } from 'fastify'
import { notFound } from '../../domain/errors.js'
import type { SearchResult, Work, WorkKind, WorkSource } from '../../domain/types.js'
import type { MemberRepository } from '../../repositories/interfaces.js'
import type { SearchService } from '../../search/search-provider.js'
import type { CatalogService } from '../../services/catalog-service.js'
import {
  browseQuerySchema,
  gameParamsSchema,
  parseInput,
  reviewSchema,
  titleParamsSchema,
  watchEntrySchema,
} from '../schemas.js'
import { requireMember } from '../session.js'

export interface TitleRoutesOptions {
  search: SearchService
  catalog: CatalogService
  members: MemberRepository
}

const perMinute = (max: number) => ({ config: { rateLimit: { max, timeWindow: '1 minute' } } })

interface TitleRef {
  source: WorkSource
  kind: WorkKind
  externalId: string
}

/** The two address spaces: TMDB films and series, and RAWG games. */
const SOURCES: Array<{ path: string; refOf: (request: FastifyRequest) => TitleRef }> = [
  {
    path: '/tmdb/:kind/:externalId',
    refOf: (request) => ({ source: 'tmdb', ...parseInput(titleParamsSchema, request.params) }),
  },
  {
    path: '/rawg/:externalId',
    refOf: (request) => ({ source: 'rawg', kind: 'game', ...parseInput(gameParamsSchema, request.params) }),
  },
]

/**
 * Browsing and rating films, series and games without importing them first.
 * A title is addressed by its source's id, plus the kind for TMDB, whose films and series have separate id spaces.
 */
export const titleRoutes: FastifyPluginAsync<TitleRoutesOptions> = async (app, { search, catalog, members }) => {
  app.addHook('preHandler', async (request) => {
    requireMember(request)
  })

  /** The stored work, or a new one built from the provider's data (never from what the client sends). */
  async function ensureWork(memberId: string, { source, kind, externalId }: TitleRef): Promise<Work> {
    const existing = catalog.findExternalWork(source, kind, externalId)
    if (existing) return existing
    const details = await search.details(kind, externalId)
    if (!details) throw notFound('Title')
    return catalog.importWork(memberId, { ...details, source, externalId }).item
  }

  /** The title shown on its page. Stored data wins; the provider fills what was not stored. */
  async function describe(ref: TitleRef, work: Work | null): Promise<SearchResult | undefined> {
    if (!work) return search.details(ref.kind, ref.externalId)
    const stored = toSearchResult(work, ref)
    // Games always ask, because platforms are not stored.
    if (stored.coverUrl && ref.source === 'tmdb') return stored
    // If the provider fails, the stored data is still shown.
    const details = await search.details(ref.kind, ref.externalId).catch(() => undefined)
    return {
      ...stored,
      coverUrl: stored.coverUrl || (details?.coverUrl ?? ''),
      synopsis: stored.synopsis || (details?.synopsis ?? ''),
      platforms: details?.platforms,
    }
  }

  app.get('/browse', perMinute(60), async (request) => {
    const { kind, list, page, genre } = parseInput(browseQuerySchema, request.query)
    return search.browse(kind, list, page, genre)
  })

  for (const { path, refOf } of SOURCES) {
    app.get(path, perMinute(60), async (request) => {
      const ref = refOf(request)
      const memberId = requireMember(request).id
      const work = catalog.findExternalWork(ref.source, ref.kind, ref.externalId) ?? null
      const title = await describe(ref, work)
      if (!title) throw notFound('Title')

      const names = new Map(members.list().map((member) => [member.id, member.name]))
      const reviews = work ? catalog.listReviews({ workId: work.id }) : []
      const entry = work ? catalog.listWatchlist(memberId).find((item) => item.workId === work.id) : undefined
      return {
        title,
        work,
        reviews: reviews.map((review) => ({ ...review, memberName: names.get(review.memberId) ?? '' })),
        watchStatus: entry?.status ?? null,
      }
    })

    app.put(`${path}/review`, perMinute(30), async (request, reply) => {
      const input = parseInput(reviewSchema, request.body)
      const memberId = requireMember(request).id
      const work = await ensureWork(memberId, refOf(request))
      const { item, created } = catalog.saveReview(memberId, work.id, input)
      return reply.status(created ? 201 : 200).send({ work, review: item })
    })

    app.put(`${path}/watchlist`, perMinute(30), async (request, reply) => {
      const { status } = parseInput(watchEntrySchema, request.body)
      const memberId = requireMember(request).id
      const work = await ensureWork(memberId, refOf(request))
      const { item, created } = catalog.saveWatchEntry(memberId, work.id, status)
      return reply.status(created ? 201 : 200).send({ work, entry: item })
    })
  }
}

function toSearchResult(work: Work, { source, externalId }: TitleRef): SearchResult {
  const { kind, title, year, genres, synopsis, coverUrl } = work
  return { source, externalId, kind, title, year, genres, synopsis, coverUrl }
}
