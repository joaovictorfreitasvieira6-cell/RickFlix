import type { WorkKind } from '../domain/types'
import type { ExternalWorkResult } from '../domain/externalWork'

/**
 * Searches external catalogs for films and games. The UI depends only on this interface,
 * so the HTTP proxy can be swapped for a fake in tests and in development.
 */
export interface WorkSearchProvider {
  search(kind: WorkKind, query: string): Promise<ExternalWorkResult[]>
}

/** Error raised when the search backend cannot answer. The message is safe to show to the user. */
export class WorkSearchError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'WorkSearchError'
  }
}
