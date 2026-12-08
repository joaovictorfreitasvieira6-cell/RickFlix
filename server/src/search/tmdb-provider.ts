import type { SearchResult } from '../domain/types.js'
import {
  MAX_RESULTS,
  PROVIDER_TIMEOUT_MS,
  providerUnavailable,
  safeCoverUrl,
  yearFrom,
  type FetchFn,
  type SearchProvider,
} from './search-provider.js'

/** TMDB movie genre ids are stable; mapping them avoids a second request per search. */
const MOVIE_GENRES: Record<number, string> = {
  28: 'Action',
  12: 'Adventure',
  16: 'Animation',
  35: 'Comedy',
  80: 'Crime',
  99: 'Documentary',
  18: 'Drama',
  10751: 'Family',
  14: 'Fantasy',
  36: 'History',
  27: 'Horror',
  10402: 'Music',
  9648: 'Mystery',
  10749: 'Romance',
  878: 'Science Fiction',
  10770: 'TV Movie',
  53: 'Thriller',
  10752: 'War',
  37: 'Western',
}

interface TmdbMovie {
  id: number
  title?: string
  release_date?: string
  genre_ids?: number[]
  overview?: string
  poster_path?: string | null
}

export class TmdbSearchProvider implements SearchProvider {
  constructor(
    private readonly apiKey: string,
    private readonly fetchFn: FetchFn = fetch,
  ) {}

  async search(query: string): Promise<SearchResult[]> {
    const url = new URL('https://api.themoviedb.org/3/search/movie')
    url.search = new URLSearchParams({ query, include_adult: 'false', api_key: this.apiKey }).toString()

    let body: { results?: TmdbMovie[] }
    try {
      const response = await this.fetchFn(url, { signal: AbortSignal.timeout(PROVIDER_TIMEOUT_MS) })
      if (!response.ok) throw new Error('bad status')
      body = (await response.json()) as { results?: TmdbMovie[] }
    } catch {
      throw providerUnavailable('TMDB')
    }

    return (body.results ?? []).slice(0, MAX_RESULTS).map((movie) => ({
      source: 'tmdb',
      externalId: String(movie.id),
      kind: 'movie',
      title: movie.title ?? 'Untitled',
      year: yearFrom(movie.release_date),
      genres: (movie.genre_ids ?? []).flatMap((id) => MOVIE_GENRES[id] ?? []),
      synopsis: movie.overview ?? '',
      coverUrl: movie.poster_path ? safeCoverUrl(`https://image.tmdb.org/t/p/w342${movie.poster_path}`) : '',
    }))
  }
}
