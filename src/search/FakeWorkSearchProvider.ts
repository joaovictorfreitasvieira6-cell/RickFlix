import type { WorkKind } from '../domain/types'
import type { ExternalWorkResult } from '../domain/externalWork'
import type { WorkSearchProvider } from './WorkSearchProvider'

/** In-memory provider for tests and development. Returns fixed results whose title contains the query. */
export class FakeWorkSearchProvider implements WorkSearchProvider {
  private readonly results: ExternalWorkResult[]

  constructor(results: ExternalWorkResult[] = FAKE_RESULTS) {
    this.results = results
  }

  async search(kind: WorkKind, query: string): Promise<ExternalWorkResult[]> {
    const needle = query.trim().toLowerCase()
    return this.results.filter((item) => item.kind === kind && item.title.toLowerCase().includes(needle))
  }
}

/** Sample results with fictional-safe data and no artwork. */
export const FAKE_RESULTS: ExternalWorkResult[] = [
  {
    source: 'tmdb',
    externalId: '603',
    kind: 'movie',
    title: 'Matrix de Teste',
    year: 1999,
    genres: ['Ficção científica'],
    synopsis: 'Exemplo.',
    coverUrl: '',
  },
  {
    source: 'rawg',
    externalId: '3498',
    kind: 'game',
    title: 'Jogo de Teste',
    year: 2013,
    genres: ['Ação'],
    synopsis: 'Exemplo.',
    coverUrl: '',
  },
]
