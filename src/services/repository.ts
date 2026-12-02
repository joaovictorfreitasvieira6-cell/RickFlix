import type { CatalogSnapshot, Member, Review, WatchEntry, Work } from '../domain/types'

/**
 * The only way the UI reads and writes data. Swap the implementation (for example for an HTTP backend)
 * without touching components or hooks.
 */
export interface CatalogRepository {
  load(): CatalogSnapshot
  addWork(work: Omit<Work, 'id'>): Work
  addReview(review: Omit<Review, 'id' | 'createdAt'>): Review
  addWatchEntry(entry: Omit<WatchEntry, 'id' | 'addedAt' | 'status'>): WatchEntry
  setWatchStatus(entryId: string, status: WatchEntry['status']): void
  removeWatchEntry(entryId: string): void
  getMember(memberId: string): Member | undefined
}

/** Minimal storage contract, so tests can pass an in-memory object instead of the browser's localStorage. */
export type KeyValueStorage = Pick<Storage, 'getItem' | 'setItem'>

export const STORAGE_KEY = 'rickflix.catalog.v1'

/** Creates a short id that is unique enough for a small group of friends. */
export function createId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
}

/** Repository backed by a key-value storage (localStorage in the app), seeded with the sample when empty. */
export class LocalCatalogRepository implements CatalogRepository {
  private readonly storage: KeyValueStorage
  private readonly now: () => string
  private snapshot: CatalogSnapshot

  constructor(storage: KeyValueStorage, seed: CatalogSnapshot, now: () => string = () => new Date().toISOString()) {
    this.storage = storage
    this.now = now
    this.snapshot = this.readStored() ?? structuredClone(seed)
  }

  load(): CatalogSnapshot {
    return structuredClone(this.snapshot)
  }

  addWork(work: Omit<Work, 'id'>): Work {
    const created: Work = { ...work, id: createId('work') }
    this.snapshot.works.push(created)
    this.persist()
    return created
  }

  /**
   * Saves the member's review of a work. A member has at most one review per work, so a second
   * save replaces the rating and text, keeps the id, and updates the date.
   */
  addReview(review: Omit<Review, 'id' | 'createdAt'>): Review {
    const existing = this.snapshot.reviews.find(
      (item) => item.workId === review.workId && item.memberId === review.memberId,
    )
    if (existing) {
      existing.rating = review.rating
      existing.text = review.text
      existing.createdAt = this.now()
      this.persist()
      return { ...existing }
    }
    const created: Review = { ...review, id: createId('review'), createdAt: this.now() }
    this.snapshot.reviews.push(created)
    this.persist()
    return created
  }

  addWatchEntry(entry: Omit<WatchEntry, 'id' | 'addedAt' | 'status'>): WatchEntry {
    const created: WatchEntry = { ...entry, id: createId('watch'), status: 'want', addedAt: this.now() }
    this.snapshot.watchlist.push(created)
    this.persist()
    return created
  }

  setWatchStatus(entryId: string, status: WatchEntry['status']): void {
    const entry = this.snapshot.watchlist.find((item) => item.id === entryId)
    if (!entry) return
    entry.status = status
    this.persist()
  }

  removeWatchEntry(entryId: string): void {
    this.snapshot.watchlist = this.snapshot.watchlist.filter((item) => item.id !== entryId)
    this.persist()
  }

  getMember(memberId: string): Member | undefined {
    return this.snapshot.members.find((member) => member.id === memberId)
  }

  private persist(): void {
    this.storage.setItem(STORAGE_KEY, JSON.stringify(this.snapshot))
  }

  private readStored(): CatalogSnapshot | null {
    const raw = this.storage.getItem(STORAGE_KEY)
    if (!raw) return null
    try {
      const parsed: unknown = JSON.parse(raw)
      return isCatalogSnapshot(parsed) ? parsed : null
    } catch {
      return null
    }
  }
}

/** Checks the stored shape so a corrupted entry falls back to the seed instead of crashing the app. */
export function isCatalogSnapshot(value: unknown): value is CatalogSnapshot {
  if (!value || typeof value !== 'object') return false
  const candidate = value as Partial<CatalogSnapshot>
  return Array.isArray(candidate.members)
    && Array.isArray(candidate.works)
    && Array.isArray(candidate.reviews)
    && Array.isArray(candidate.watchlist)
}
