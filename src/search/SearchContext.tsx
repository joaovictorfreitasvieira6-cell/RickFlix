import type { ReactNode } from 'react'
import type { WorkSearchProvider } from './WorkSearchProvider'
import { SearchStoreContext } from './searchStore'

/** Gives the UI a search provider. Components never build their own fetch calls. */
export function SearchProvider({ provider, children }: { provider: WorkSearchProvider; children: ReactNode }) {
  return <SearchStoreContext.Provider value={provider}>{children}</SearchStoreContext.Provider>
}
