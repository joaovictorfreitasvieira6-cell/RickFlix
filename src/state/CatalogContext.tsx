import { useCallback, useMemo, useState, type ReactNode } from 'react'
import type { CatalogRepository } from '../services/repository'
import type { CatalogSnapshot } from '../domain/types'
import { CatalogContext, type CatalogContextValue } from './catalogStore'


interface CatalogProviderProps {
  repository: CatalogRepository
  currentMemberId: string
  children: ReactNode
}

/** Holds the catalog snapshot in React state and refreshes it after each write through the repository. */
export function CatalogProvider({ repository, currentMemberId, children }: CatalogProviderProps) {
  const [snapshot, setSnapshot] = useState<CatalogSnapshot>(() => repository.load())

  const refresh = useCallback(() => setSnapshot(repository.load()), [repository])

  const addWork = useCallback<CatalogContextValue['addWork']>((work) => {
    const created = repository.addWork({ ...work, createdBy: currentMemberId })
    refresh()
    return created
  }, [repository, currentMemberId, refresh])

  const addReview = useCallback<CatalogContextValue['addReview']>((workId, rating, text) => {
    const created = repository.addReview({ workId, memberId: currentMemberId, rating, text })
    refresh()
    return created
  }, [repository, currentMemberId, refresh])

  const addToWatchlist = useCallback<CatalogContextValue['addToWatchlist']>((workId) => {
    const created = repository.addWatchEntry({ workId, memberId: currentMemberId })
    refresh()
    return created
  }, [repository, currentMemberId, refresh])

  const setWatchStatus = useCallback<CatalogContextValue['setWatchStatus']>((entryId, status) => {
    repository.setWatchStatus(entryId, status)
    refresh()
  }, [repository, refresh])

  const removeFromWatchlist = useCallback<CatalogContextValue['removeFromWatchlist']>((entryId) => {
    repository.removeWatchEntry(entryId)
    refresh()
  }, [repository, refresh])

  const value = useMemo<CatalogContextValue>(() => ({
    snapshot,
    currentMemberId,
    addWork,
    addReview,
    addToWatchlist,
    setWatchStatus,
    removeFromWatchlist,
  }), [snapshot, currentMemberId, addWork, addReview, addToWatchlist, setWatchStatus, removeFromWatchlist])

  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>
}
