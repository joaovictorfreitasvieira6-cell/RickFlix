import { createContext } from 'react'
import type { Review, WatchEntry, Work, CatalogSnapshot } from '../domain/types'

export interface CatalogContextValue {
  snapshot: CatalogSnapshot
  currentMemberId: string
  /** Message when the last change could not be saved to the browser, otherwise null. */
  storageError: string | null
  addWork: (work: Omit<Work, 'id' | 'createdBy'>) => Work
  importWork: (work: Omit<Work, 'id' | 'createdBy'>) => Work
  addReview: (workId: string, rating: number, text: string) => Review
  addToWatchlist: (workId: string) => WatchEntry
  setWatchStatus: (entryId: string, status: WatchEntry['status']) => void
  removeFromWatchlist: (entryId: string) => void
}

/** React context holding the catalog state and its actions. Read it through useCatalog. */
export const CatalogContext = createContext<CatalogContextValue | null>(null)
