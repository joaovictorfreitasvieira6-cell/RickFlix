/** Kinds of works a friend can log. */
export type WorkKind = 'movie' | 'game'

/** A film or game in the shared catalog. */
export interface Work {
  id: string
  kind: WorkKind
  title: string
  year: number
  genres: string[]
  synopsis: string
  /** Cover image URL. Empty string shows a placeholder, so no copyrighted art ships in the repo. */
  coverUrl: string
  createdBy: string
  /** Where the work was imported from, if it came from an external catalog. */
  source?: ExternalSource
  /** Id of the work in the external catalog. Together with source it prevents importing the same work twice. */
  externalId?: string
}

/** External catalogs that can supply works. */
export type ExternalSource = 'tmdb' | 'rawg'

/** A person in the group. */
export interface Member {
  id: string
  name: string
  handle: string
}

/** A rating (1 to 5 stars) and an optional written review. */
export interface Review {
  id: string
  workId: string
  memberId: string
  rating: number
  text: string
  createdAt: string
}

/** Status of an entry in a personal backlog. */
export type WatchStatus = 'want' | 'done'

/** An item in a member's "quero assistir / jogar" list. */
export interface WatchEntry {
  id: string
  memberId: string
  workId: string
  status: WatchStatus
  addedAt: string
}

/** Everything the app stores, in one shape. */
export interface CatalogSnapshot {
  members: Member[]
  works: Work[]
  reviews: Review[]
  watchlist: WatchEntry[]
}
