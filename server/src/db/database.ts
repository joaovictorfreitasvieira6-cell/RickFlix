import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { DatabaseSync } from 'node:sqlite'

const worksTable = (name: string) => `
CREATE TABLE IF NOT EXISTS ${name} (
  id          TEXT PRIMARY KEY,
  kind        TEXT NOT NULL CHECK (kind IN ('movie', 'series', 'game')),
  title       TEXT NOT NULL,
  year        INTEGER,
  genres      TEXT NOT NULL DEFAULT '[]',
  synopsis    TEXT NOT NULL DEFAULT '',
  cover_url   TEXT NOT NULL DEFAULT '',
  created_by  TEXT NOT NULL REFERENCES members(id),
  source      TEXT CHECK (source IN ('tmdb', 'rawg')),
  external_id TEXT,
  created_at  TEXT NOT NULL,
  CHECK ((source IS NULL) = (external_id IS NULL)),
  UNIQUE (source, kind, external_id)
);
`

const WORK_COLUMNS = 'id, kind, title, year, genres, synopsis, cover_url, created_by, source, external_id, created_at'

const SCHEMA = `
CREATE TABLE IF NOT EXISTS members (
  id            TEXT PRIMARY KEY,
  name          TEXT NOT NULL,
  handle        TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL,
  created_at    TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  member_id  TEXT NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL
);

${worksTable('works')}

CREATE TABLE IF NOT EXISTS reviews (
  id         TEXT PRIMARY KEY,
  work_id    TEXT NOT NULL REFERENCES works(id) ON DELETE CASCADE,
  member_id  TEXT NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  rating     INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  text       TEXT NOT NULL DEFAULT '' CHECK (length(text) <= 800),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE (work_id, member_id)
);

CREATE TABLE IF NOT EXISTS watchlist (
  id        TEXT PRIMARY KEY,
  member_id TEXT NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  work_id   TEXT NOT NULL REFERENCES works(id) ON DELETE CASCADE,
  status    TEXT NOT NULL CHECK (status IN ('want', 'done')),
  added_at  TEXT NOT NULL,
  UNIQUE (member_id, work_id)
);
`

/** Opens (and creates if needed) the SQLite database. Use ":memory:" in tests. */
export function openDatabase(path: string): DatabaseSync {
  if (path !== ':memory:') {
    mkdirSync(dirname(path), { recursive: true })
  }
  const db = new DatabaseSync(path)
  db.exec('PRAGMA foreign_keys = ON;')
  if (path !== ':memory:') {
    db.exec('PRAGMA journal_mode = WAL;')
  }
  db.exec(SCHEMA)
  addSeriesKind(db)
  return db
}

/**
 * Databases created before series existed have a CHECK that rejects them. SQLite cannot alter a CHECK,
 * so the works table is rebuilt once, in a transaction. Does nothing on an up to date database.
 */
function addSeriesKind(db: DatabaseSync): void {
  const table = db.prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'works'").get()
  if (String(table?.sql).includes("'series'")) return

  // Off while the table is swapped, otherwise DROP TABLE would cascade to reviews and watchlist.
  db.exec('PRAGMA foreign_keys = OFF;')
  try {
    db.exec('BEGIN IMMEDIATE')
    try {
      db.exec(worksTable('works_new'))
      db.exec(`INSERT INTO works_new (${WORK_COLUMNS}) SELECT ${WORK_COLUMNS} FROM works`)
      db.exec('DROP TABLE works')
      db.exec('ALTER TABLE works_new RENAME TO works')
      if (db.prepare('PRAGMA foreign_key_check').all().length > 0) throw new Error('Works migration broke references')
      db.exec('COMMIT')
    } catch (error) {
      db.exec('ROLLBACK')
      throw error
    }
  } finally {
    db.exec('PRAGMA foreign_keys = ON;')
  }
}
