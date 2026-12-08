import type { SearchResult, WorkKind } from '../domain/types.js'
import type { BrowseList, BrowsePage, TitleCatalog } from './search-provider.js'
import { gameGenreName } from './rawg-provider.js'
import { genreName } from './tmdb-provider.js'

/** Fictional sample data, used when no API key is configured. */
const FIXTURES: SearchResult[] = [
  {
    source: 'tmdb',
    externalId: 'fixture-1',
    kind: 'movie',
    title: 'Portal Gun Chronicles',
    year: 2019,
    genres: ['Ficção científica', 'Comédia'],
    synopsis: 'Um cientista e o neto saltam entre dimensões.',
    coverUrl: '',
  },
  {
    source: 'tmdb',
    externalId: 'fixture-2',
    kind: 'movie',
    title: 'The Citadel',
    year: 2021,
    genres: ['Ficção científica', 'Drama'],
    synopsis: 'Uma cidade erguida por incontáveis versões das mesmas pessoas.',
    coverUrl: '',
  },
  {
    source: 'tmdb',
    externalId: 'fixture-3',
    kind: 'movie',
    title: 'Interdimensional Cable',
    year: 2015,
    genres: ['Comédia'],
    synopsis: 'Zapeando por realidades infinitas.',
    coverUrl: '',
  },
  {
    source: 'tmdb',
    externalId: 'fixture-11',
    kind: 'series',
    title: 'Garage Lab',
    year: 2013,
    genres: ['Animação', 'Comédia'],
    synopsis: 'Experimentos de garagem que sempre saem do controle.',
    coverUrl: '',
  },
  {
    source: 'tmdb',
    externalId: 'fixture-12',
    kind: 'series',
    title: 'Council of Echoes',
    year: 2020,
    genres: ['Ficção científica e Fantasia'],
    synopsis: 'Um conselho em que todos pensam igual, até alguém discordar.',
    coverUrl: '',
  },
  {
    source: 'tmdb',
    externalId: 'fixture-13',
    kind: 'series',
    title: 'Anatomy Park Rangers',
    year: 2017,
    genres: ['Ação e Aventura'],
    synopsis: 'Guardas de um parque muito pequeno.',
    coverUrl: '',
  },
  {
    source: 'rawg',
    externalId: 'fixture-101',
    kind: 'game',
    title: 'Roy: A Life Well Lived',
    year: 2016,
    genres: ['Simulação'],
    synopsis: 'Live an entire life inside an arcade cabinet.',
    coverUrl: '',
  },
  {
    source: 'rawg',
    externalId: 'fixture-102',
    kind: 'game',
    title: 'Blips and Chitz Racer',
    year: 2018,
    genres: ['Corrida', 'Arcade'],
    synopsis: "A racing game from the galaxy's best arcade.",
    coverUrl: '',
  },
  {
    source: 'rawg',
    externalId: 'fixture-103',
    kind: 'game',
    title: 'Space Cruiser Tactics',
    year: 2022,
    genres: ['Estratégia'],
    synopsis: 'Command a garage-built spaceship.',
    coverUrl: '',
  },
]

export class FixtureCatalog implements TitleCatalog {
  constructor(private readonly kind: WorkKind) {}

  async search(query: string): Promise<SearchResult[]> {
    const needle = query.trim().toLowerCase()
    return this.all().filter((item) => item.title.toLowerCase().includes(needle))
  }

  /** The same single page for every list. */
  async browse(_list: BrowseList, page: number, genre?: number | string): Promise<BrowsePage> {
    let name: string | undefined
    if (genre !== undefined) {
      name = this.kind === 'game' ? gameGenreName(String(genre)) : genreName(this.kind, Number(genre))
    }
    const results = this.all().filter((item) => !name || item.genres.includes(name))
    return { results: page === 1 ? results : [], page, totalPages: 1 }
  }

  async details(externalId: string): Promise<SearchResult | undefined> {
    return this.all().find((item) => item.externalId === externalId)
  }

  private all(): SearchResult[] {
    return FIXTURES.filter((item) => item.kind === this.kind)
  }
}
