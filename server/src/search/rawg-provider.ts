import type { SearchResult } from '../domain/types.js'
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

/** RAWG genre slugs and their names in pt-BR. */
const GENRE_NAMES: Record<string, string> = {
  action: 'Ação',
  adventure: 'Aventura',
  'role-playing-games-rpg': 'RPG',
  shooter: 'Tiro',
  strategy: 'Estratégia',
  racing: 'Corrida',
  sports: 'Esportes',
  puzzle: 'Quebra-cabeça',
  platformer: 'Plataforma',
  fighting: 'Luta',
  indie: 'Indie',
  simulation: 'Simulação',
  arcade: 'Arcade',
  casual: 'Casual',
  'massively-multiplayer': 'Multijogador massivo',
  family: 'Família',
  'board-games': 'Tabuleiro',
  card: 'Cartas',
  educational: 'Educativo',
}

const GENRE_CATEGORIES = [
  'action',
  'adventure',
  'role-playing-games-rpg',
  'shooter',
  'strategy',
  'racing',
  'sports',
  'puzzle',
  'platformer',
  'fighting',
  'indie',
  'simulation',
]

/** The only categories a client can ask for. Horror is a tag in RAWG, not a genre. */
const CATEGORIES = new Map<string, Record<string, string>>([
  ...GENRE_CATEGORIES.map((slug): [string, Record<string, string>] => [slug, { genres: slug }]),
  ['horror', { tags: 'horror' }],
])

export const isGameCategory = (slug: string) => CATEGORIES.has(slug)

/** The name a category's games carry in `genres`. Horror is a tag, so no game lists it. */
export const gameGenreName = (slug: string): string => GENRE_NAMES[slug] ?? 'Terror'

const PAGE_SIZE = 40
const MAX_PAGE = 500
/** "Em alta" looks at releases of the last months. */
const RECENT_MONTHS = 6
/** Floors for "mais bem avaliados": a good score, from a game enough people have in their libraries. */
const MIN_METACRITIC = 75
const MIN_ADDED_TOP_RATED = 300
/** Search hits that fewer people than this added are mostly fan projects. */
const MIN_ADDED_SEARCH = 20
const ADULT_TAGS = new Set(['hentai', 'khentai', 'nsfw', 'porn', 'eroge'])

interface RawgGame {
  id: number
  name?: string
  released?: string | null
  added?: number
  genres?: { name: string; slug?: string }[]
  platforms?: { platform?: { name?: string } }[] | null
  tags?: { slug?: string }[] | null
  esrb_rating?: { slug?: string } | null
  background_image?: string | null
  /** Only in the detail endpoint. */
  description_raw?: string
}

interface RawgList {
  count?: number
  results?: RawgGame[]
}

const isAdult = (game: RawgGame) =>
  game.esrb_rating?.slug === 'adults-only' || (game.tags ?? []).some((tag) => ADULT_TAGS.has(tag.slug ?? ''))

/** Only images from RAWG's CDN, resized: the originals are several times larger than a cover needs. */
function rawgCover(url: string | null | undefined): string {
  const safe = safeCoverUrl(url)
  if (!safe || new URL(safe).hostname !== 'media.rawg.io') return ''
  return safe.replace(/\/media\/(games|screenshots)\//, '/media/resize/640/-/$1/')
}

/** Descriptions are in English, often followed by a Spanish copy. */
const synopsisFrom = (text = '') => (text.split(/\n\s*Espa[ñn]ol\s*\n/)[0] ?? '').trim().slice(0, 2000)

export class RawgCatalog implements TitleCatalog {
  constructor(
    private readonly apiKey: string,
    private readonly fetchFn: FetchFn = fetch,
    private readonly now: () => Date = () => new Date(),
  ) {}

  async search(query: string): Promise<SearchResult[]> {
    const body = await this.request<RawgList>('/games', {
      search: query,
      search_precise: 'true',
      page_size: String(PAGE_SIZE),
    })
    // RAWG answers 200 for any search, so a 404 means the API itself is wrong.
    if (!body) throw providerUnavailable('RAWG')
    const games = (body.results ?? []).filter((game) => !isAdult(game) && rawgCover(game.background_image))
    const known = games.filter((game) => (game.added ?? 0) >= MIN_ADDED_SEARCH)
    // An obscure game searched by name still shows up when nothing better matches.
    return (known.length > 0 ? known : games).slice(0, MAX_RESULTS).map((game) => this.normalize(game))
  }

  async browse(list: BrowseList, page: number, genre?: number | string): Promise<BrowsePage> {
    const params: Record<string, string> = {
      page: String(page),
      page_size: String(PAGE_SIZE),
      exclude_additions: 'true',
      ordering: '-added',
      ...(genre === undefined ? {} : CATEGORIES.get(String(genre))),
    }
    if (list === 'trending') params.dates = this.recentDates()
    if (list === 'top_rated') {
      params.ordering = '-metacritic'
      params.metacritic = `${MIN_METACRITIC},100`
    }

    const body = await this.request<RawgList>('/games', params)
    // RAWG answers 404 past the last page.
    if (!body) {
      if (page === 1) throw providerUnavailable('RAWG')
      return { results: [], page, totalPages: page }
    }
    const results = (body.results ?? []).filter(
      (game) =>
        !isAdult(game) &&
        rawgCover(game.background_image) &&
        (list !== 'top_rated' || (game.added ?? 0) >= MIN_ADDED_TOP_RATED),
    )
    return {
      results: results.map((game) => this.normalize(game)),
      page,
      totalPages: Math.min(Math.max(Math.ceil((body.count ?? 0) / PAGE_SIZE), 1), MAX_PAGE),
    }
  }

  async details(externalId: string): Promise<SearchResult | undefined> {
    // The id goes into the URL path, so only digits are accepted.
    if (!/^\d+$/.test(externalId)) return undefined
    const game = await this.request<RawgGame>(`/games/${externalId}`)
    if (!game?.id || isAdult(game)) return undefined
    return {
      ...this.normalize(game),
      synopsis: synopsisFrom(game.description_raw),
      platforms: (game.platforms ?? []).flatMap((entry) => entry.platform?.name ?? []).slice(0, 15),
    }
  }

  private recentDates(): string {
    const end = this.now()
    const start = new Date(end)
    start.setUTCMonth(start.getUTCMonth() - RECENT_MONTHS)
    return `${start.toISOString().slice(0, 10)},${end.toISOString().slice(0, 10)}`
  }

  /** Undefined for 404. Any other failure becomes a generic 502. */
  private async request<T>(path: string, params: Record<string, string> = {}): Promise<T | undefined> {
    const url = new URL(`https://api.rawg.io/api${path}`)
    url.search = new URLSearchParams({ ...params, key: this.apiKey }).toString()
    try {
      const response = await this.fetchFn(url, { signal: AbortSignal.timeout(PROVIDER_TIMEOUT_MS) })
      if (response.status === 404) return undefined
      if (!response.ok) throw new Error('bad status')
      return (await response.json()) as T
    } catch {
      throw providerUnavailable('RAWG')
    }
  }

  private normalize(game: RawgGame): SearchResult {
    return {
      source: 'rawg',
      externalId: String(game.id),
      kind: 'game',
      title: (game.name || 'Sem título').slice(0, 200),
      year: yearFrom(game.released),
      genres: (game.genres ?? []).map((genre) => GENRE_NAMES[genre.slug ?? ''] ?? genre.name).slice(0, 10),
      // The list endpoint has no description; a detail call per hit would cost one request each.
      synopsis: '',
      coverUrl: rawgCover(game.background_image),
    }
  }
}
