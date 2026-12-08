import type { TitleKind } from '../domain/types.js'
import { FixtureCatalog } from './fixture-provider.js'
import { RawgSearchProvider } from './rawg-provider.js'
import { SearchService, type FetchFn, type TitleCatalog } from './search-provider.js'
import { TmdbCatalog } from './tmdb-provider.js'

/** Real providers when a key is set; fixtures otherwise. */
export function createSearchService(
  keys: { tmdbApiKey?: string; rawgApiKey?: string },
  fetchFn: FetchFn = fetch,
): SearchService {
  const titles = (kind: TitleKind): TitleCatalog =>
    keys.tmdbApiKey ? new TmdbCatalog(keys.tmdbApiKey, kind, fetchFn) : new FixtureCatalog(kind)
  return new SearchService(
    { movie: titles('movie'), series: titles('series') },
    keys.rawgApiKey ? new RawgSearchProvider(keys.rawgApiKey, fetchFn) : new FixtureCatalog('game'),
  )
}
