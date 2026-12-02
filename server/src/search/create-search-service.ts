import { FixtureSearchProvider } from './fixture-provider.js'
import { RawgSearchProvider } from './rawg-provider.js'
import { SearchService, type FetchFn } from './search-provider.js'
import { TmdbSearchProvider } from './tmdb-provider.js'

/** Real providers when a key is set; fixtures otherwise. */
export function createSearchService(
  keys: { tmdbApiKey?: string; rawgApiKey?: string },
  fetchFn: FetchFn = fetch,
): SearchService {
  return new SearchService({
    movie: keys.tmdbApiKey ? new TmdbSearchProvider(keys.tmdbApiKey, fetchFn) : new FixtureSearchProvider('movie'),
    game: keys.rawgApiKey ? new RawgSearchProvider(keys.rawgApiKey, fetchFn) : new FixtureSearchProvider('game'),
  })
}
