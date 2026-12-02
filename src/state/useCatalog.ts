import { useContext } from 'react'
import { CatalogContext } from './catalogStore'
import type { CatalogContextValue } from './catalogStore'

/** Reads the catalog state and actions. Must be used inside a CatalogProvider. */
export function useCatalog(): CatalogContextValue {
  const value = useContext(CatalogContext)
  if (!value) throw new Error('useCatalog must be used inside CatalogProvider')
  return value
}
