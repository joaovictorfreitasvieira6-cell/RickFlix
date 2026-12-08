import { notFound } from '../domain/errors.js'
import type { Review, WatchEntry, WatchStatus, Work, WorkKind, WorkSource } from '../domain/types.js'
import type {
  InsertResult,
  ReviewFilter,
  ReviewRepository,
  WatchlistRepository,
  WorkRepository,
} from '../repositories/interfaces.js'

export interface WorkDetails {
  kind: WorkKind
  title: string
  year: number | null
  genres: string[]
  synopsis: string
  coverUrl: string
}

/**
 * Catalog rules. The acting member always comes from the session, never from
 * the request body, so a member can only change their own reviews and list.
 */
export class CatalogService {
  constructor(
    private readonly works: WorkRepository,
    private readonly reviews: ReviewRepository,
    private readonly watchlist: WatchlistRepository,
  ) {}

  listWorks(kind?: WorkKind): Work[] {
    return this.works.list(kind)
  }

  getWork(id: string): Work {
    const work = this.works.findById(id)
    if (!work) throw notFound('Work')
    return work
  }

  createWork(memberId: string, details: WorkDetails): Work {
    return this.works.create({ ...details, createdBy: memberId, source: null, externalId: null })
  }

  findExternalWork(source: WorkSource, kind: WorkKind, externalId: string): Work | undefined {
    return this.works.findBySource(source, kind, externalId)
  }

  importWork(memberId: string, details: WorkDetails & { source: WorkSource; externalId: string }): InsertResult<Work> {
    return this.works.createIfAbsentBySource({ ...details, createdBy: memberId })
  }

  listReviews(filter: ReviewFilter): Review[] {
    return this.reviews.list(filter)
  }

  saveReview(memberId: string, workId: string, input: { rating: number; text: string }): InsertResult<Review> {
    this.getWork(workId)
    return this.reviews.upsert({ workId, memberId, ...input })
  }

  deleteReview(memberId: string, workId: string): void {
    if (!this.reviews.delete(workId, memberId)) throw notFound('Review')
  }

  listWatchlist(memberId: string): WatchEntry[] {
    return this.watchlist.listByMember(memberId)
  }

  saveWatchEntry(memberId: string, workId: string, status: WatchStatus): InsertResult<WatchEntry> {
    this.getWork(workId)
    return this.watchlist.upsert({ memberId, workId, status })
  }

  deleteWatchEntry(memberId: string, workId: string): void {
    if (!this.watchlist.delete(memberId, workId)) throw notFound('Watchlist entry')
  }
}
