import type { Member, Review, WatchEntry, WatchStatus, Work, WorkKind, WorkSource } from '../domain/types.js'

export interface MemberWithPassword extends Member {
  passwordHash: string
}

export interface NewMember {
  name: string
  handle: string
  passwordHash: string
}

export interface MemberRepository {
  create(input: NewMember): Member
  findById(id: string): Member | undefined
  findByHandle(handle: string): MemberWithPassword | undefined
  list(): Member[]
}

export interface SessionRepository {
  create(tokenHash: string, memberId: string, expiresAt: Date): void
  /** Returns the member id of a session that has not expired at `now`. */
  findActiveMemberId(tokenHash: string, now: Date): string | undefined
  delete(tokenHash: string): void
  deleteExpired(now: Date): void
}

export interface NewWork {
  kind: WorkKind
  title: string
  year: number | null
  genres: string[]
  synopsis: string
  coverUrl: string
  createdBy: string
  source: WorkSource | null
  externalId: string | null
}

export interface InsertResult<T> {
  item: T
  created: boolean
}

export interface WorkRepository {
  list(kind?: WorkKind): Work[]
  findById(id: string): Work | undefined
  create(input: NewWork): Work
  /** External ids are unique per source and kind: TMDB film 603 and series 603 are different works. */
  findBySource(source: WorkSource, kind: WorkKind, externalId: string): Work | undefined
  /** Inserts unless a work with the same source + kind + externalId exists; then returns that one. */
  createIfAbsentBySource(input: NewWork & { source: WorkSource; externalId: string }): InsertResult<Work>
}

export interface ReviewFilter {
  workId?: string
  memberId?: string
}

export interface ReviewRepository {
  list(filter: ReviewFilter): Review[]
  /** One review per (workId, memberId): inserts or replaces rating and text. */
  upsert(input: { workId: string; memberId: string; rating: number; text: string }): InsertResult<Review>
  delete(workId: string, memberId: string): boolean
}

export interface WatchlistRepository {
  listByMember(memberId: string): WatchEntry[]
  upsert(input: { memberId: string; workId: string; status: WatchStatus }): InsertResult<WatchEntry>
  delete(memberId: string, workId: string): boolean
}

export interface Repositories {
  members: MemberRepository
  sessions: SessionRepository
  works: WorkRepository
  reviews: ReviewRepository
  watchlist: WatchlistRepository
}
