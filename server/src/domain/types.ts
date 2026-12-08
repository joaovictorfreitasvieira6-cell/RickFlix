/** Mirrors src/domain/types.ts of the frontend, plus the fields the server owns. */
export type WorkKind = 'movie' | 'series' | 'game'
/** Kinds that come from TMDB. */
export type TitleKind = Exclude<WorkKind, 'game'>
export type WorkSource = 'tmdb' | 'rawg'
export type WatchStatus = 'want' | 'done'

export interface Member {
  id: string
  name: string
  handle: string
}

export interface Work {
  id: string
  kind: WorkKind
  title: string
  /** Null when the provider does not know the release year. */
  year: number | null
  genres: string[]
  synopsis: string
  /** Empty string or an https URL. */
  coverUrl: string
  createdBy: string
  source: WorkSource | null
  externalId: string | null
}

export interface Review {
  id: string
  workId: string
  memberId: string
  rating: number
  text: string
  createdAt: string
  updatedAt: string
}

export interface WatchEntry {
  id: string
  memberId: string
  workId: string
  status: WatchStatus
  addedAt: string
}

/** A search hit from an external catalog, normalized for both providers. */
export interface SearchResult {
  source: WorkSource
  externalId: string
  kind: WorkKind
  title: string
  year: number | null
  genres: string[]
  synopsis: string
  coverUrl: string
  /** Games only, and only in a title's details. */
  platforms?: string[]
}
