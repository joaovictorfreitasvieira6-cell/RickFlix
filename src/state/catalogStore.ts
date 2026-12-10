import { createContext } from 'react'
import type { TitleRef } from '../titles/titlePaths'
import type { CatalogSnapshot, Member, ProfilePatch, Review, WatchEntry } from '../domain/types'

export interface CatalogContextValue {
  snapshot: CatalogSnapshot
  currentMemberId: string
  /** Message when the last change could not be saved to the browser, otherwise null. */
  storageError: string | null
  /** Writes for TMDB titles: server first. Rejects, changing nothing, when the server fails. */
  titles: {
    saveReview: (ref: TitleRef, rating: number, text: string) => Promise<void>
    saveWatch: (ref: TitleRef, status: WatchEntry['status']) => Promise<void>
    removeWatch: (ref: TitleRef) => Promise<void>
  }
  addReview: (workId: string, rating: number, text: string) => Review
  addToWatchlist: (workId: string) => WatchEntry
  setWatchStatus: (entryId: string, status: WatchEntry['status']) => void
  removeFromWatchlist: (entryId: string) => void
  updateProfile: (patch: ProfilePatch) => Member | undefined
}

/** React context holding the catalog state and its actions. Read it through useCatalog. */
export const CatalogContext = createContext<CatalogContextValue | null>(null)
