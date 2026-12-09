import { AppError } from '../domain/errors.js'
import type { SearchResult, WorkKind } from '../domain/types.js'
import { TtlCache } from './ttl-cache.js'

/** One external catalog (TMDB, RAWG, fixtures). */
export interface SearchProvider {
  search(query: string): Promise<SearchResult[]>
}

export type BrowseList = 'trending' | 'popular' | 'top_rated'

export interface BrowsePage {
  results: SearchResult[]
  page: number
  totalPages: number
}

/** A catalog of films, series or games that can also be browsed. */
export interface TitleCatalog extends SearchProvider {
  /** `genre` is a TMDB genre id of this catalog's kind, or a RAWG category slug. */
  browse(list: BrowseList, page: number, genre?: number | string): Promise<BrowsePage>
  /** Undefined when the catalog has no such title. */
  details(externalId: string): Promise<SearchResult | undefined>
}

export type FetchFn = typeof fetch

export const MAX_RESULTS = 10
export const PROVIDER_TIMEOUT_MS = 5000
const CACHE_TTL_MS = 10 * 60 * 1000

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

/** Picks the provider for each kind. Browse lists and title details are cached to spare the API quota. */
export class SearchService {
  private readonly lists = new TtlCache<BrowsePage>(CACHE_TTL_MS)
  private readonly titleDetails = new TtlCache<SearchResult | undefined>(CACHE_TTL_MS)

  constructor(private readonly catalogs: Record<WorkKind, TitleCatalog>) {}

  search(kind: WorkKind, query: string): Promise<SearchResult[]> {
    return this.catalogs[kind].search(query)
  }

  browse(kind: WorkKind, list: BrowseList, page: number, genre?: number | string): Promise<BrowsePage> {
    // With a genre, TMDB's trending and popular are the same query, so they share one cache entry.
    const effective = kind !== 'game' && genre !== undefined && list === 'trending' ? 'popular' : list
    return this.lists.get(`${kind}:${effective}:${page}:${genre ?? ''}`, () =>
      this.catalogs[kind].browse(effective, page, genre),
    )
  }

  details(kind: WorkKind, externalId: string): Promise<SearchResult | undefined> {
    return this.titleDetails.get(`${kind}:${externalId}`, () => this.catalogs[kind].details(externalId))
  }
}
