import type { WorkKind } from '../domain/types'
import type { ExternalWorkResult } from '../domain/externalWork'
import { WorkSearchError, type WorkSearchProvider } from './WorkSearchProvider'

export type FetchLike = (input: string, init?: RequestInit) => Promise<Pick<Response, 'ok' | 'status' | 'json'>>

/** Calls the group's backend proxy, which holds the TMDB and RAWG keys. The browser never talks to those APIs. */
export class HttpWorkSearchProvider implements WorkSearchProvider {
  private readonly baseUrl: string
  private readonly fetchImpl: FetchLike

  constructor(baseUrl: string, fetchImpl: FetchLike = (input, init) => fetch(input, init)) {
    this.baseUrl = baseUrl
    this.fetchImpl = fetchImpl
  }

  async search(kind: WorkKind, query: string): Promise<ExternalWorkResult[]> {
    const params = new URLSearchParams({ kind, q: query.trim() })
    let response: Awaited<ReturnType<FetchLike>>
    try {
      response = await this.fetchImpl(`${this.baseUrl}/api/search?${params.toString()}`, {
        headers: { Accept: 'application/json' },
      })
    } catch {
      throw new WorkSearchError(
        'Não foi possível falar com o servidor de busca. Tente de novo ou cadastre manualmente.',
      )
    }
    if (!response.ok) {
      throw new WorkSearchError(`A busca falhou (erro ${response.status}). Tente de novo ou cadastre manualmente.`)
    }
    const body: unknown = await response.json()
    // The server answers `{ results: [...] }` (see contracts/search-response.json).
    const results = (body as { results?: unknown } | null)?.results
    return Array.isArray(results) ? results.filter(isExternalWorkResult) : []
  }
}

/** Reads the proxy base URL from the environment. Empty means the same origin. */
export function baseUrlFromEnv(value: string | undefined): string {
  return (value ?? '').replace(/\/+$/, '')
}

/** Checks the shape of each result, so one malformed item cannot break the list. */
export function isExternalWorkResult(value: unknown): value is ExternalWorkResult {
  if (!value || typeof value !== 'object') return false
  const item = value as Partial<ExternalWorkResult>
  return (
    (item.source === 'tmdb' || item.source === 'rawg') &&
    typeof item.externalId === 'string' &&
    (item.kind === 'movie' || item.kind === 'game') &&
    typeof item.title === 'string' &&
    (typeof item.year === 'number' || item.year === null) &&
    Array.isArray(item.genres) &&
    typeof item.synopsis === 'string' &&
    typeof item.coverUrl === 'string'
  )
}
