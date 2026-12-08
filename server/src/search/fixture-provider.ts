import type { SearchResult, WorkKind } from '../domain/types.js'
import type { SearchProvider } from './search-provider.js'

/** Fictional sample data, used when no API key is configured. */
const FIXTURES: SearchResult[] = [
  {
    source: 'tmdb',
    externalId: 'fixture-1',
    kind: 'movie',
    title: 'Portal Gun Chronicles',
    year: 2019,
    genres: ['Science Fiction', 'Comedy'],
    synopsis: 'A scientist and his grandson hop between dimensions.',
    coverUrl: '',
  },
  {
    source: 'tmdb',
    externalId: 'fixture-2',
    kind: 'movie',
    title: 'The Citadel',
    year: 2021,
    genres: ['Science Fiction', 'Drama'],
    synopsis: 'A city built by countless versions of the same people.',
    coverUrl: '',
  },
  {
    source: 'tmdb',
    externalId: 'fixture-3',
    kind: 'movie',
    title: 'Interdimensional Cable',
    year: 2015,
    genres: ['Comedy'],
    synopsis: 'Channel surfing across infinite realities.',
    coverUrl: '',
  },
  {
    source: 'rawg',
    externalId: 'fixture-101',
    kind: 'game',
    title: 'Roy: A Life Well Lived',
    year: 2016,
    genres: ['Simulation'],
    synopsis: 'Live an entire life inside an arcade cabinet.',
    coverUrl: '',
  },
  {
    source: 'rawg',
    externalId: 'fixture-102',
    kind: 'game',
    title: 'Blips and Chitz Racer',
    year: 2018,
    genres: ['Racing', 'Arcade'],
    synopsis: "A racing game from the galaxy's best arcade.",
    coverUrl: '',
  },
  {
    source: 'rawg',
    externalId: 'fixture-103',
    kind: 'game',
    title: 'Space Cruiser Tactics',
    year: 2022,
    genres: ['Strategy'],
    synopsis: 'Command a garage-built spaceship.',
    coverUrl: '',
  },
]

export class FixtureSearchProvider implements SearchProvider {
  constructor(private readonly kind: WorkKind) {}

  async search(query: string): Promise<SearchResult[]> {
    const needle = query.trim().toLowerCase()
    return FIXTURES.filter((item) => item.kind === this.kind && item.title.toLowerCase().includes(needle))
  }
}
