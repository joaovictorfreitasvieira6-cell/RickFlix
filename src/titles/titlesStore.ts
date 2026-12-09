import { createContext, useContext } from 'react'
import type { TitlesApi } from './TitlesApi'

export const TitlesContext = createContext<TitlesApi | null>(null)

/** The titles API given by TitlesContext. Throws when used outside it. */
export function useTitlesApi(): TitlesApi {
  const api = useContext(TitlesContext)
  if (!api) throw new Error('useTitlesApi must be used inside TitlesContext')
  return api
}
