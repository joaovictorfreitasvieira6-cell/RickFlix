import type { SearchResult, TitleKind } from '../domain/types.js'
import {
  MAX_RESULTS,
  PROVIDER_TIMEOUT_MS,
  providerUnavailable,
  safeCoverUrl,
  yearFrom,
  type BrowseList,
  type BrowsePage,
  type FetchFn,
  type TitleCatalog,
} from './search-provider.js'

/** TMDB genre ids are stable; mapping them avoids a second request per search. Names are in pt-BR. */
const GENRES: Record<TitleKind, Record<number, string>> = {
  movie: {
    28: 'Ação',
    12: 'Aventura',
    16: 'Animação',
    35: 'Comédia',
    80: 'Crime',
    99: 'Documentário',
    18: 'Drama',
    10751: 'Família',
    14: 'Fantasia',
    36: 'História',
    27: 'Terror',
    10402: 'Música',
    9648: 'Mistério',
    10749: 'Romance',
    878: 'Ficção científica',
    10770: 'Cinema TV',
    53: 'Thriller',
    10752: 'Guerra',
    37: 'Faroeste',
  },
  series: {
    10759: 'Ação e Aventura',
    16: 'Animação',
    35: 'Comédia',
    80: 'Crime',
    99: 'Documentário',
    18: 'Drama',
    10751: 'Família',
    10762: 'Infantil',
    9648: 'Mistério',
    10763: 'Notícias',
    10764: 'Reality',
    10765: 'Ficção científica e Fantasia',
    10766: 'Novela',
    10767: 'Talk show',
    10768: 'Guerra e Política',
    37: 'Faroeste',
  },
}

/** Only these ids reach TMDB's `with_genres`. Films and series have different lists. */
export const isGenreId = (kind: TitleKind, id: number) => Object.hasOwn(GENRES[kind], id)

export const genreName = (kind: TitleKind, id: number): string | undefined => GENRES[kind][id]

/** Keeps a title with a handful of perfect votes from topping a genre. */
const MIN_VOTES = 200

/** TMDB refuses pages above this. */
export const TMDB_MAX_PAGE = 500

/** Films use title/release_date, series use name/first_air_date; lists send genre ids, details send objects. */
interface TmdbTitle {
  id: number
  adult?: boolean
  title?: string
  name?: string
  release_date?: string
  first_air_date?: string
  genre_ids?: number[]
  genres?: { id: number }[]
  overview?: string
  poster_path?: string | null
}

interface TmdbList {
  results?: TmdbTitle[]
  total_pages?: number
}

export class TmdbCatalog implements TitleCatalog {
  private readonly segment: 'movie' | 'tv'

  constructor(
    private readonly apiKey: string,
    private readonly kind: TitleKind,
    private readonly fetchFn: FetchFn = fetch,
  ) {
    this.segment = kind === 'movie' ? 'movie' : 'tv'
  }

  async search(query: string): Promise<SearchResult[]> {
    const body = await this.request<TmdbList>(`/search/${this.segment}`, { query, include_adult: 'false' })
    return (body?.results ?? []).slice(0, MAX_RESULTS).map((item) => this.normalize(item))
  }

  async browse(list: BrowseList, page: number, genre?: number | string): Promise<BrowsePage> {
    let path = list === 'trending' ? `/trending/${this.segment}/week` : `/${this.segment}/${list}`
    const params: Record<string, string> = { region: 'BR', page: String(page) }
    if (genre !== undefined) {
      // Trending and popular have no genre filter in TMDB, so a genre always goes through discover.
      path = `/discover/${this.segment}`
      params.with_genres = String(genre)
      params.include_adult = 'false'
      params.sort_by = list === 'top_rated' ? 'vote_average.desc' : 'popularity.desc'
      if (list === 'top_rated') params['vote_count.gte'] = String(MIN_VOTES)
    }
    const body = await this.request<TmdbList>(path, params)
    if (!body) throw providerUnavailable('TMDB')
    return {
      results: (body.results ?? []).filter((item) => !item.adult).map((item) => this.normalize(item)),
      page,
      totalPages: Math.min(body.total_pages ?? 1, TMDB_MAX_PAGE),
    }
  }

  async details(externalId: string): Promise<SearchResult | undefined> {
    // The id goes into the URL path, so only digits are accepted.
    if (!/^\d+$/.test(externalId)) return undefined
    const item = await this.request<TmdbTitle>(`/${this.segment}/${externalId}`)
    return item && !item.adult ? this.normalize(item) : undefined
  }

  /** Undefined for 404. Any other failure becomes a generic 502. */
  private async request<T>(path: string, params: Record<string, string> = {}): Promise<T | undefined> {
    const url = new URL(`https://api.themoviedb.org/3${path}`)
    url.search = new URLSearchParams({ ...params, language: 'pt-BR', api_key: this.apiKey }).toString()
    try {
      const response = await this.fetchFn(url, { signal: AbortSignal.timeout(PROVIDER_TIMEOUT_MS) })
      if (response.status === 404) return undefined
      if (!response.ok) throw new Error('bad status')
      return (await response.json()) as T
    } catch {
      throw providerUnavailable('TMDB')
    }
  }

  private normalize(item: TmdbTitle): SearchResult {
    const genreIds = item.genre_ids ?? item.genres?.map((genre) => genre.id) ?? []
    return {
      source: 'tmdb',
      externalId: String(item.id),
      kind: this.kind,
      // Sizes match the limits of the catalog schema.
      title: (item.title || item.name || 'Sem título').slice(0, 200),
      year: yearFrom(item.release_date ?? item.first_air_date),
      genres: genreIds.flatMap((id) => GENRES[this.kind][id] ?? []).slice(0, 10),
      synopsis: (item.overview ?? '').slice(0, 2000),
      coverUrl: item.poster_path ? safeCoverUrl(`https://image.tmdb.org/t/p/w342${item.poster_path}`) : '',
    }
  }
}
