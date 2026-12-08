import { AppError } from '../domain/errors.js'
import type { SearchResult, TitleKind, WorkKind } from '../domain/types.js'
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

/** A catalog of films or series that can also be browsed. */
export interface TitleCatalog extends SearchProvider {
  /** `genre` is a TMDB genre id of this catalog's kind. */
  browse(list: BrowseList, page: number, genre?: number): Promise<BrowsePage>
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

  constructor(
    private readonly titles: Record<TitleKind, TitleCatalog>,
    private readonly games: SearchProvider,
  ) {}

  search(kind: WorkKind, query: string): Promise<SearchResult[]> {
    return (kind === 'game' ? this.games : this.titles[kind]).search(query)
  }

  browse(kind: TitleKind, list: BrowseList, page: number, genre?: number): Promise<BrowsePage> {
    // With a genre, trending and popular are the same TMDB query, so they share one cache entry.
    const effective = genre !== undefined && list === 'trending' ? 'popular' : list
    return this.lists.get(`${kind}:${effective}:${page}:${genre ?? ''}`, () =>
      this.titles[kind].browse(effective, page, genre),
    )
  }

  details(kind: TitleKind, externalId: string): Promise<SearchResult | undefined> {
    return this.titleDetails.get(`${kind}:${externalId}`, () => this.titles[kind].details(externalId))
  }
}
