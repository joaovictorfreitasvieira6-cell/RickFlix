import type { CatalogSnapshot, Member, ProfilePatch, Review, WatchEntry, Work } from '../domain/types'
import { sanitizeSnapshot } from './snapshotGuard'
import { isAlreadyImported } from '../domain/externalWork'

/**
 * The only way the UI reads and writes data. Swap the implementation (for example for an HTTP backend)
 * without touching components or hooks. Writes never throw: if the browser cannot save, the change stays
 * in memory and lastSaveFailed() reports it.
 */
export interface CatalogRepository {
  load(): CatalogSnapshot
  addWork(work: Omit<Work, 'id'>): Work
  importWork(work: Omit<Work, 'id'>): Work
  addReview(review: Omit<Review, 'id' | 'createdAt'>): Review
  addWatchEntry(entry: Omit<WatchEntry, 'id' | 'addedAt' | 'status'>): WatchEntry
  setWatchStatus(entryId: string, status: WatchEntry['status']): void
  removeWatchEntry(entryId: string): void
  getMember(memberId: string): Member | undefined
  lastSaveFailed(): boolean
  updateMember(memberId: string, patch: ProfilePatch): Member | undefined
}

/** Minimal storage contract, so tests can pass an in-memory object instead of the browser's localStorage. */
export type KeyValueStorage = Pick<Storage, 'getItem' | 'setItem'>

export const STORAGE_KEY = 'rickflix.catalog.v1'

/** Shown when the browser refuses to save (usually the storage is full). The data is kept until the page is closed. */
export const STORAGE_FULL_MESSAGE =
  'Não foi possível salvar neste navegador (espaço cheio). As alterações ficam só nesta página até você recarregar. Use imagens menores ou remova alguma capa.'

/** Creates a short id that is unique enough for a small group of friends. */
export function createId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
}

/** Repository backed by a key-value storage (localStorage in the app), seeded with the sample when empty. */
export class LocalCatalogRepository implements CatalogRepository {
  private readonly storage: KeyValueStorage
  private readonly now: () => string
  private readonly allowLocalHttp: boolean
  private snapshot: CatalogSnapshot
  private saveFailed = false

  constructor(
    storage: KeyValueStorage,
    seed: CatalogSnapshot,
    now: () => string = () => new Date().toISOString(),
    allowLocalHttp = false,
  ) {
    this.storage = storage
    this.now = now
    this.allowLocalHttp = allowLocalHttp
    this.snapshot = this.readStored() ?? structuredClone(seed)
  }

  load(): CatalogSnapshot {
    return structuredClone(this.snapshot)
  }

  lastSaveFailed(): boolean {
    return this.saveFailed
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
  importWork(work: Omit<Work, 'id'>): Work {
    if (
      work.source &&
      work.externalId &&
      isAlreadyImported(this.snapshot.works, { source: work.source, externalId: work.externalId })
    ) {
      const existing = this.snapshot.works.find(
        (item) => item.source === work.source && item.externalId === work.externalId,
      )
      if (existing) return existing
    }
    return this.addWork(work)
  }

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

  /** Changes profile fields of one member. Unknown members are ignored. */
  updateMember(memberId: string, patch: ProfilePatch): Member | undefined {
    const member = this.snapshot.members.find((item) => item.id === memberId)
    if (!member) return undefined
    Object.assign(member, patch)
    this.persist()
    return { ...member }
  }

  /** Saves the snapshot. A failure (for example a full quota) is recorded, and the in-memory data is kept. */
  private persist(): void {
    try {
      this.storage.setItem(STORAGE_KEY, JSON.stringify(this.snapshot))
      this.saveFailed = false
    } catch {
      this.saveFailed = true
    }
  }

  private readStored(): CatalogSnapshot | null {
    let raw: string | null
    try {
      raw = this.storage.getItem(STORAGE_KEY)
    } catch {
      return null
    }
    if (!raw) return null
    try {
      const parsed: unknown = JSON.parse(raw)
      return sanitizeSnapshot(parsed, this.allowLocalHttp)
    } catch {
      return null
    }
  }
}
