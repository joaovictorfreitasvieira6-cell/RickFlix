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

interface RawgGame {
  id: number
  name?: string
  released?: string | null
  genres?: { name: string }[]
  background_image?: string | null
}

export class RawgSearchProvider implements SearchProvider {
  constructor(
    private readonly apiKey: string,
    private readonly fetchFn: FetchFn = fetch,
  ) {}

  async search(query: string): Promise<SearchResult[]> {
    const url = new URL('https://api.rawg.io/api/games')
    url.search = new URLSearchParams({
      search: query,
      page_size: String(MAX_RESULTS),
      key: this.apiKey,
    }).toString()

    let body: { results?: RawgGame[] }
    try {
      const response = await this.fetchFn(url, { signal: AbortSignal.timeout(PROVIDER_TIMEOUT_MS) })
      if (!response.ok) throw new Error('bad status')
      body = (await response.json()) as { results?: RawgGame[] }
    } catch {
      throw providerUnavailable('RAWG')
    }

    return (body.results ?? []).slice(0, MAX_RESULTS).map((game) => ({
      source: 'rawg',
      externalId: String(game.id),
      kind: 'game',
      title: game.name ?? 'Untitled',
      year: yearFrom(game.released),
      genres: (game.genres ?? []).map((genre) => genre.name),
      // The list endpoint has no description; a detail call per hit would cost one request each.
      synopsis: '',
      coverUrl: safeCoverUrl(game.background_image),
    }))
  }
}
