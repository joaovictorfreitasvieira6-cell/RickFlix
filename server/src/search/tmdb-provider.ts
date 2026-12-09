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

/** TMDB movie genre ids are stable; mapping them avoids a second request per search. Names are TMDB's pt-BR ones. */
const MOVIE_GENRES: Record<number, string> = {
  28: 'Ação', 12: 'Aventura', 16: 'Animação', 35: 'Comédia', 80: 'Crime',
  99: 'Documentário', 18: 'Drama', 10751: 'Família', 14: 'Fantasia', 36: 'História',
  27: 'Terror', 10402: 'Música', 9648: 'Mistério', 10749: 'Romance', 878: 'Ficção científica',
  10770: 'Cinema TV', 53: 'Thriller', 10752: 'Guerra', 37: 'Faroeste',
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
    url.search = new URLSearchParams({ query, language: 'pt-BR', include_adult: 'false', api_key: this.apiKey }).toString()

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
      title: movie.title ?? 'Sem título',
      year: yearFrom(movie.release_date),
      genres: (movie.genre_ids ?? []).flatMap((id) => MOVIE_GENRES[id] ?? []),
      synopsis: movie.overview ?? '',
      coverUrl: movie.poster_path ? safeCoverUrl(`https://image.tmdb.org/t/p/w342${movie.poster_path}`) : '',
    }))
  }
}
