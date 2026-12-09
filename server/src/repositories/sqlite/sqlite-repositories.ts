import { randomUUID } from 'node:crypto'
import type { DatabaseSync } from 'node:sqlite'
import { handleTaken } from '../../domain/errors.js'
import type { Member, Review, WatchEntry, Work, WorkKind, WorkSource } from '../../domain/types.js'
import type {
  MemberRepository,
  MemberWithPassword,
  Repositories,
  ReviewRepository,
  SessionRepository,
  WatchlistRepository,
  WorkRepository,
} from '../interfaces.js'

type Row = Record<string, unknown>

const nowIso = () => new Date().toISOString()

function toMember(row: Row): Member {
  return { id: String(row.id), name: String(row.name), handle: String(row.handle) }
}

function toWork(row: Row): Work {
  return {
    id: String(row.id),
    kind: row.kind as WorkKind,
    title: String(row.title),
    year: row.year === null ? null : Number(row.year),
    genres: JSON.parse(String(row.genres)) as string[],
    synopsis: String(row.synopsis),
    coverUrl: String(row.cover_url),
    createdBy: String(row.created_by),
    source: (row.source ?? null) as Work['source'],
    externalId: row.external_id === null ? null : String(row.external_id),
  }
}

function toReview(row: Row): Review {
  return {
    id: String(row.id),
    workId: String(row.work_id),
    memberId: String(row.member_id),
    rating: Number(row.rating),
    text: String(row.text),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  }
}

function toWatchEntry(row: Row): WatchEntry {
  return {
    id: String(row.id),
    memberId: String(row.member_id),
    workId: String(row.work_id),
    status: row.status as WatchEntry['status'],
    addedAt: String(row.added_at),
  }
}

export class SqliteMemberRepository implements MemberRepository {
  constructor(private readonly db: DatabaseSync) {}

  create(input: { name: string; handle: string; passwordHash: string }): Member {
    const id = randomUUID()
    try {
      this.db
        .prepare('INSERT INTO members (id, name, handle, password_hash, created_at) VALUES (?, ?, ?, ?, ?)')
        .run(id, input.name, input.handle, input.passwordHash, nowIso())
    } catch (error) {
      // Two sign-ups racing for the same handle: the UNIQUE index wins, report it as a conflict.
      if (String((error as Error).message).includes('UNIQUE constraint failed: members.handle')) {
        throw handleTaken()
      }
      throw error
    }
    return { id, name: input.name, handle: input.handle }
  }

  findById(id: string): Member | undefined {
    const row = this.db.prepare('SELECT id, name, handle FROM members WHERE id = ?').get(id)
    return row ? toMember(row) : undefined
  }

  findByHandle(handle: string): MemberWithPassword | undefined {
    const row = this.db.prepare('SELECT id, name, handle, password_hash FROM members WHERE handle = ?').get(handle)
    return row ? { ...toMember(row), passwordHash: String(row.password_hash) } : undefined
  }

  list(): Member[] {
    return this.db.prepare('SELECT id, name, handle FROM members ORDER BY name').all().map(toMember)
  }
}

export class SqliteSessionRepository implements SessionRepository {
  constructor(private readonly db: DatabaseSync) {}

  create(tokenHash: string, memberId: string, expiresAt: Date): void {
    this.db
      .prepare('INSERT INTO sessions (token_hash, member_id, expires_at) VALUES (?, ?, ?)')
      .run(tokenHash, memberId, expiresAt.toISOString())
  }

  findActiveMemberId(tokenHash: string, now: Date): string | undefined {
    const row = this.db
      .prepare('SELECT member_id FROM sessions WHERE token_hash = ? AND expires_at > ?')
      .get(tokenHash, now.toISOString())
    return row ? String(row.member_id) : undefined
  }

  delete(tokenHash: string): void {
    this.db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash)
  }

  deleteExpired(now: Date): void {
    this.db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(now.toISOString())
  }
}

export class SqliteWorkRepository implements WorkRepository {
  constructor(private readonly db: DatabaseSync) {}

  list(kind?: WorkKind): Work[] {
    const rows = kind
      ? this.db.prepare('SELECT * FROM works WHERE kind = ? ORDER BY created_at DESC').all(kind)
      : this.db.prepare('SELECT * FROM works ORDER BY created_at DESC').all()
    return rows.map(toWork)
  }

  findById(id: string): Work | undefined {
    const row = this.db.prepare('SELECT * FROM works WHERE id = ?').get(id)
    return row ? toWork(row) : undefined
  }

  create(input: Parameters<WorkRepository['create']>[0]): Work {
    const id = randomUUID()
    this.insert(id, input, false)
    return this.findById(id) as Work
  }

  createIfAbsentBySource(input: Parameters<WorkRepository['createIfAbsentBySource']>[0]) {
    const id = randomUUID()
    // ON CONFLICT DO NOTHING keeps this safe under concurrent imports of the same item.
    const created = this.insert(id, input, true)
    const item = this.findBySource(input.source, input.kind, input.externalId) as Work
    return { item, created }
  }

  findBySource(source: WorkSource, kind: WorkKind, externalId: string): Work | undefined {
    const row = this.db
      .prepare('SELECT * FROM works WHERE source = ? AND kind = ? AND external_id = ?')
      .get(source, kind, externalId)
    return row ? toWork(row) : undefined
  }

  private insert(id: string, input: Parameters<WorkRepository['create']>[0], ignoreConflict: boolean) {
    const conflict = ignoreConflict ? ' ON CONFLICT DO NOTHING' : ''
    const result = this.db
      .prepare(
        `INSERT INTO works (id, kind, title, year, genres, synopsis, cover_url, created_by, source, external_id, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)${conflict}`,
      )
      .run(
        id,
        input.kind,
        input.title,
        input.year,
        JSON.stringify(input.genres),
        input.synopsis,
        input.coverUrl,
        input.createdBy,
        input.source,
        input.externalId,
        nowIso(),
      )
    return Number(result.changes) > 0
  }
}

export class SqliteReviewRepository implements ReviewRepository {
  constructor(private readonly db: DatabaseSync) {}

  list(filter: { workId?: string; memberId?: string }): Review[] {
    const rows = this.db
      .prepare(
        `SELECT * FROM reviews
         WHERE (:workId IS NULL OR work_id = :workId) AND (:memberId IS NULL OR member_id = :memberId)
         ORDER BY updated_at DESC`,
      )
      .all({ workId: filter.workId ?? null, memberId: filter.memberId ?? null })
    return rows.map(toReview)
  }

  upsert(input: { workId: string; memberId: string; rating: number; text: string }) {
    const existed = this.db
      .prepare('SELECT 1 FROM reviews WHERE work_id = ? AND member_id = ?')
      .get(input.workId, input.memberId)
    const now = nowIso()
    this.db
      .prepare(
        `INSERT INTO reviews (id, work_id, member_id, rating, text, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT (work_id, member_id) DO UPDATE SET
           rating = excluded.rating, text = excluded.text, updated_at = excluded.updated_at`,
      )
      .run(randomUUID(), input.workId, input.memberId, input.rating, input.text, now, now)
    const row = this.db
      .prepare('SELECT * FROM reviews WHERE work_id = ? AND member_id = ?')
      .get(input.workId, input.memberId)
    return { item: toReview(row as Row), created: !existed }
  }

  delete(workId: string, memberId: string): boolean {
    const result = this.db.prepare('DELETE FROM reviews WHERE work_id = ? AND member_id = ?').run(workId, memberId)
    return Number(result.changes) > 0
  }
}

export class SqliteWatchlistRepository implements WatchlistRepository {
  constructor(private readonly db: DatabaseSync) {}

  listByMember(memberId: string): WatchEntry[] {
    return this.db
      .prepare('SELECT * FROM watchlist WHERE member_id = ? ORDER BY added_at DESC')
      .all(memberId)
      .map(toWatchEntry)
  }

  upsert(input: { memberId: string; workId: string; status: WatchEntry['status'] }) {
    const existed = this.db
      .prepare('SELECT 1 FROM watchlist WHERE member_id = ? AND work_id = ?')
      .get(input.memberId, input.workId)
    this.db
      .prepare(
        `INSERT INTO watchlist (id, member_id, work_id, status, added_at) VALUES (?, ?, ?, ?, ?)
         ON CONFLICT (member_id, work_id) DO UPDATE SET status = excluded.status`,
      )
      .run(randomUUID(), input.memberId, input.workId, input.status, nowIso())
    const row = this.db
      .prepare('SELECT * FROM watchlist WHERE member_id = ? AND work_id = ?')
      .get(input.memberId, input.workId)
    return { item: toWatchEntry(row as Row), created: !existed }
  }

  delete(memberId: string, workId: string): boolean {
    const result = this.db.prepare('DELETE FROM watchlist WHERE member_id = ? AND work_id = ?').run(memberId, workId)
    return Number(result.changes) > 0
  }
}

export function createSqliteRepositories(db: DatabaseSync): Repositories {
  return {
    members: new SqliteMemberRepository(db),
    sessions: new SqliteSessionRepository(db),
    works: new SqliteWorkRepository(db),
    reviews: new SqliteReviewRepository(db),
    watchlist: new SqliteWatchlistRepository(db),
  }
}
