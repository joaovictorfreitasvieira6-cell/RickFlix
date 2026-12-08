import { useCallback, useMemo, useState, type ReactNode } from 'react'
import { STORAGE_FULL_MESSAGE, type CatalogRepository } from '../services/repository'
import type { CatalogSnapshot } from '../domain/types'
import { CatalogContext, type CatalogContextValue } from './catalogStore'
import { useSession } from '../auth/useSession'
import { withSignedInName } from './memberIdentity'

interface CatalogProviderProps {
  repository: CatalogRepository
  currentMemberId: string
  children: ReactNode
}

/** Holds the catalog snapshot in React state and refreshes it after each write through the repository. */
export function CatalogProvider({ repository, currentMemberId, children }: CatalogProviderProps) {
  const [rawSnapshot, setSnapshot] = useState<CatalogSnapshot>(() => repository.load())
  const { member: signedIn } = useSession()
  // The sample member "me" shows the real signed-in name. Stored data is not changed.
  const snapshot = useMemo(() => withSignedInName(rawSnapshot, signedIn), [rawSnapshot, signedIn])
  const [storageError, setStorageError] = useState<string | null>(null)

  const refresh = useCallback(() => {
    setSnapshot(repository.load())
    setStorageError(repository.lastSaveFailed() ? STORAGE_FULL_MESSAGE : null)
  }, [repository])

  const addWork = useCallback<CatalogContextValue['addWork']>(
    (work) => {
      const created = repository.addWork({ ...work, createdBy: currentMemberId })
      refresh()
      return created
    },
    [repository, currentMemberId, refresh],
  )

  const importWork = useCallback<CatalogContextValue['importWork']>(
    (work) => {
      const saved = repository.importWork({ ...work, createdBy: currentMemberId })
      refresh()
      return saved
    },
    [repository, currentMemberId, refresh],
  )

  const addReview = useCallback<CatalogContextValue['addReview']>(
    (workId, rating, text) => {
      const created = repository.addReview({ workId, memberId: currentMemberId, rating, text })
      refresh()
      return created
    },
    [repository, currentMemberId, refresh],
  )

  const addToWatchlist = useCallback<CatalogContextValue['addToWatchlist']>(
    (workId) => {
      const created = repository.addWatchEntry({ workId, memberId: currentMemberId })
      refresh()
      return created
    },
    [repository, currentMemberId, refresh],
  )

  const setWatchStatus = useCallback<CatalogContextValue['setWatchStatus']>(
    (entryId, status) => {
      repository.setWatchStatus(entryId, status)
      refresh()
    },
    [repository, refresh],
  )

  const removeFromWatchlist = useCallback<CatalogContextValue['removeFromWatchlist']>(
    (entryId) => {
      repository.removeWatchEntry(entryId)
      refresh()
    },
    [repository, refresh],
  )

  const updateProfile = useCallback<CatalogContextValue['updateProfile']>(
    (patch) => {
      const updated = repository.updateMember(currentMemberId, patch)
      refresh()
      return updated
    },
    [repository, currentMemberId, refresh],
  )

  const value = useMemo<CatalogContextValue>(
    () => ({
      snapshot,
      currentMemberId,
      storageError,
      addWork,
      importWork,
      addReview,
      addToWatchlist,
      setWatchStatus,
      removeFromWatchlist,
      updateProfile,
    }),
    [
      snapshot,
      currentMemberId,
      storageError,
      addWork,
      importWork,
      addReview,
      addToWatchlist,
      setWatchStatus,
      removeFromWatchlist,
      updateProfile,
    ],
  )

  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>
}
