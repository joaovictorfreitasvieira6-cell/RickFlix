import { createContext } from 'react'
import type { WorkSearchProvider } from './WorkSearchProvider'

/** Holds the search provider for the UI. Read it through useWorkSearch. */
export const SearchStoreContext = createContext<WorkSearchProvider | null>(null)
