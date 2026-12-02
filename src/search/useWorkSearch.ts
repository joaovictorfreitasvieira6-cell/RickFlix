import { useContext } from 'react'
import type { WorkSearchProvider } from './WorkSearchProvider'
import { SearchStoreContext } from './searchStore'

/** The search provider given by SearchProvider. Throws when used outside it. */
export function useWorkSearch(): WorkSearchProvider {
  const provider = useContext(SearchStoreContext)
  if (!provider) throw new Error('useWorkSearch must be used inside SearchProvider')
  return provider
}
