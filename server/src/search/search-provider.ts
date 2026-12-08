import { AppError } from '../domain/errors.js'
import type { SearchResult, WorkKind } from '../domain/types.js'

/** One external catalog (TMDB, RAWG, fixtures). */
export interface SearchProvider {
  search(query: string): Promise<SearchResult[]>
}

export type FetchFn = typeof fetch

export const MAX_RESULTS = 10
export const PROVIDER_TIMEOUT_MS = 5000

/** Thrown for any provider failure. Carries no URL or upstream message, so keys cannot leak. */
export const providerUnavailable = (provider: string) =>
  new AppError(502, 'SEARCH_PROVIDER_ERROR', `${provider} search is unavailable right now`)

/** Keeps only https image URLs; anything else becomes an empty cover. */
export function safeCoverUrl(url: string | null | undefined): string {
  if (!url) return ''
  try {
    return new URL(url).protocol === 'https:' ? url : ''
  } catch {
    return ''
  }
}

export function yearFrom(date: string | null | undefined): number | null {
  const year = Number(date?.slice(0, 4))
  return Number.isInteger(year) && year > 1800 ? year : null
}

/** Picks the provider for each kind. */
export class SearchService {
  constructor(private readonly providers: Record<WorkKind, SearchProvider>) {}

  search(kind: WorkKind, query: string): Promise<SearchResult[]> {
    return this.providers[kind].search(query)
  }
}
