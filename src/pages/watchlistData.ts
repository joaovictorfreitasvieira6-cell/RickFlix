import type { WatchEntry, Work } from '../domain/types'

export interface WatchlistRow {
  entry: WatchEntry
  work: Work
}

/** The current member's list, pairing each entry with its work. Pending items come first, then by date added. */
export function buildWatchlistRows(works: Work[], watchlist: WatchEntry[], memberId: string): WatchlistRow[] {
  const worksById = new Map(works.map((work) => [work.id, work]))
  return watchlist
    .filter((entry) => entry.memberId === memberId)
    .flatMap((entry) => {
      const work = worksById.get(entry.workId)
      return work ? [{ entry, work }] : []
    })
    .sort((a, b) => {
      if (a.entry.status !== b.entry.status) return a.entry.status === 'want' ? -1 : 1
      return a.entry.addedAt.localeCompare(b.entry.addedAt)
    })
}
