import type { FastifyPluginAsync, FastifyRequest } from 'fastify'
import { notFound } from '../../domain/errors.js'
import type { SearchResult, Work } from '../../domain/types.js'
import type { MemberRepository } from '../../repositories/interfaces.js'
import type { SearchService } from '../../search/search-provider.js'
import type { CatalogService } from '../../services/catalog-service.js'
import { browseQuerySchema, parseInput, reviewSchema, titleParamsSchema, watchEntrySchema } from '../schemas.js'
import { requireMember } from '../session.js'

export interface TitleRoutesOptions {
  search: SearchService
  catalog: CatalogService
  members: MemberRepository
}

const params = (request: FastifyRequest) => parseInput(titleParamsSchema, request.params)

const perMinute = (max: number) => ({ config: { rateLimit: { max, timeWindow: '1 minute' } } })

/**
 * Browsing and rating TMDB films and series without importing them first.
 * A title is addressed by kind + TMDB id, because films and series have separate id spaces.
 */
export const titleRoutes: FastifyPluginAsync<TitleRoutesOptions> = async (app, { search, catalog, members }) => {
  app.addHook('preHandler', async (request) => {
    requireMember(request)
  })

  /** The stored work, or a new one built from TMDB data (never from what the client sends). */
  async function ensureWork(memberId: string, request: FastifyRequest): Promise<Work> {
    const { kind, externalId } = params(request)
    const existing = catalog.findExternalWork('tmdb', kind, externalId)
    if (existing) return existing
    const details = await search.details(kind, externalId)
    if (!details) throw notFound('Title')
    return catalog.importWork(memberId, { ...details, source: 'tmdb', externalId }).item
  }

  app.get('/browse', perMinute(60), async (request) => {
    const { kind, list, page, genre } = parseInput(browseQuerySchema, request.query)
    return search.browse(kind, list, page, genre)
  })

  app.get('/tmdb/:kind/:externalId', perMinute(60), async (request) => {
    const { kind, externalId } = params(request)
    const memberId = requireMember(request).id
    const work = catalog.findExternalWork('tmdb', kind, externalId) ?? null
    let title = work ? toSearchResult(work, externalId) : await search.details(kind, externalId)
    if (!title) throw notFound('Title')
    // A work saved without a cover takes TMDB's. If TMDB fails, the stored data is still shown.
    if (!title.coverUrl) {
      const details = await search.details(kind, externalId).catch(() => undefined)
      title = { ...title, coverUrl: details?.coverUrl ?? '' }
    }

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

  app.put('/tmdb/:kind/:externalId/review', perMinute(30), async (request, reply) => {
    const input = parseInput(reviewSchema, request.body)
    const memberId = requireMember(request).id
    const work = await ensureWork(memberId, request)
    const { item, created } = catalog.saveReview(memberId, work.id, input)
    return reply.status(created ? 201 : 200).send({ work, review: item })
  })

  app.put('/tmdb/:kind/:externalId/watchlist', perMinute(30), async (request, reply) => {
    const { status } = parseInput(watchEntrySchema, request.body)
    const memberId = requireMember(request).id
    const work = await ensureWork(memberId, request)
    const { item, created } = catalog.saveWatchEntry(memberId, work.id, status)
    return reply.status(created ? 201 : 200).send({ work, entry: item })
  })
}

function toSearchResult({ kind, title, year, genres, synopsis, coverUrl }: Work, externalId: string): SearchResult {
  return { source: 'tmdb', externalId, kind, title, year, genres, synopsis, coverUrl }
}
