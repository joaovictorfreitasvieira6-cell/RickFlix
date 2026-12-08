import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { DatabaseSync } from 'node:sqlite'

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

CREATE TABLE IF NOT EXISTS works (
  id          TEXT PRIMARY KEY,
  kind        TEXT NOT NULL CHECK (kind IN ('movie', 'game')),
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
  UNIQUE (source, external_id)
);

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
  return db
}
