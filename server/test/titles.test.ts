import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { openDatabase } from '../src/db/database.js'
import { createSearchService } from '../src/search/create-search-service.js'
import type { FetchFn } from '../src/search/search-provider.js'
import { createTestApp, signUp, testConfig, type TestContext } from './helpers.js'

const KEY = 'tmdb-secret-key-abc'

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status })

const movie = { id: 603, title: 'Matrix', release_date: '1999-03-31', genre_ids: [28], overview: 'Neo.' }
const show = { id: 603, name: 'Série 603', first_air_date: '2005-01-01', genre_ids: [10765, 18] }

/** Answers like TMDB for the paths the server uses; id 404 does not exist. */
const fakeTmdb = () =>
  vi.fn<FetchFn>(async (input) => {
    const { pathname } = new URL(String(input))
    if (pathname.endsWith('/404')) return json({}, 404)
    if (pathname === '/3/movie/603') return json({ ...movie, genre_ids: undefined, genres: [{ id: 28 }] })
    if (pathname === '/3/tv/603') return json(show)
    return json({ results: [pathname.includes('/tv') ? show : movie, { id: 9, adult: true }], total_pages: 900 })
  })

let ctx: TestContext | undefined
afterEach(async () => {
  await ctx?.app.close()
  ctx = undefined
})

async function start(fetchFn = fakeTmdb()) {
  ctx = await createTestApp({ config: testConfig({ tmdbApiKey: KEY }), fetchFn })
  const app = ctx.app
  const rick = await signUp(app, 'rick', 'Rick')
  const get = (url: string, cookie = rick.cookie) => app.inject({ url, headers: { cookie } })
  const put = (url: string, payload: object, cookie = rick.cookie) =>
    app.inject({ method: 'PUT', url, headers: { cookie }, payload })
  return { fetchFn, app, get, put }
}

describe('GET /api/browse', () => {
  it.each([
    ['movie', 'trending', '/3/trending/movie/week'],
    ['movie', 'popular', '/3/movie/popular'],
    ['movie', 'top_rated', '/3/movie/top_rated'],
    ['series', 'trending', '/3/trending/tv/week'],
    ['series', 'popular', '/3/tv/popular'],
    ['series', 'top_rated', '/3/tv/top_rated'],
  ])('maps %s %s to TMDB in pt-BR', async (kind, list, path) => {
    const { get, fetchFn } = await start()
    const response = await get(`/api/browse?kind=${kind}&list=${list}&page=2`)
    expect(response.statusCode).toBe(200)
    expect(response.json()).toMatchObject({ page: 2, totalPages: 500, results: [{ kind, externalId: '603' }] })
    expect(response.json().results).toHaveLength(1)
    const url = new URL(String(fetchFn.mock.calls[0]?.[0]))
    expect(url.pathname).toBe(path)
    expect(Object.fromEntries(url.searchParams)).toMatchObject({ language: 'pt-BR', region: 'BR', page: '2' })
    expect(response.body).not.toContain(KEY)
  })

  it('caches a list, but not a failure', async () => {
    const fetchFn = fakeTmdb()
    fetchFn.mockResolvedValueOnce(json({}, 500))
    const { get } = await start(fetchFn)
    expect((await get('/api/browse?kind=movie')).statusCode).toBe(502)
    expect((await get('/api/browse?kind=movie')).statusCode).toBe(200)
    expect((await get('/api/browse?kind=movie')).statusCode).toBe(200)
    expect(fetchFn).toHaveBeenCalledTimes(2)
  })

  it('needs a session and validates the query', async () => {
    const { app, get } = await start()
    expect((await app.inject({ url: '/api/browse?kind=movie' })).statusCode).toBe(401)
    for (const query of ['kind=game', 'kind=movie&list=x', 'kind=movie&page=501', 'kind=movie&page=0']) {
      expect((await get(`/api/browse?${query}`)).statusCode).toBe(400)
    }
  })

  it('serves fixtures for films and series without a key', async () => {
    const service = createSearchService({})
    expect((await service.browse('series', 'popular', 1)).results.every((item) => item.kind === 'series')).toBe(true)
    expect((await service.browse('movie', 'trending', 1)).results.length).toBeGreaterThan(0)
    expect(await service.search('series', 'garage')).toHaveLength(1)
  })
})

describe('GET /api/browse by genre', () => {
  it.each([
    ['movie', 'popular', 27, '/3/discover/movie', 'popularity.desc'],
    ['movie', 'top_rated', 27, '/3/discover/movie', 'vote_average.desc'],
    ['series', 'trending', 9648, '/3/discover/tv', 'popularity.desc'],
  ])('discovers %s %s of genre %i', async (kind, list, genre, path, sort) => {
    const { get, fetchFn } = await start()
    const response = await get(`/api/browse?kind=${kind}&list=${list}&genre=${genre}`)
    expect(response.statusCode).toBe(200)
    expect(response.body).not.toContain(KEY)
    const url = new URL(String(fetchFn.mock.calls[0]?.[0]))
    expect(url.pathname).toBe(path)
    expect(Object.fromEntries(url.searchParams)).toMatchObject({
      with_genres: String(genre),
      sort_by: sort,
      language: 'pt-BR',
      region: 'BR',
    })
    expect(url.searchParams.get('vote_count.gte')).toBe(list === 'top_rated' ? '200' : null)
  })

  it('rejects genres unknown for the kind', async () => {
    const { get, fetchFn } = await start()
    for (const query of [
      'kind=series&genre=27',
      'kind=movie&genre=10765',
      'kind=movie&genre=1',
      'kind=movie&genre=27,28',
      'kind=movie&genre=27%7C28',
      'kind=movie&genre=27&genre=28',
      'kind=movie&genre=',
      'kind=movie&genre=abc',
    ]) {
      expect((await get(`/api/browse?${query}`)).statusCode, query).toBe(400)
    }
    expect(fetchFn).not.toHaveBeenCalled()
  })

  it('does not pass a free with_genres to TMDB', async () => {
    const { get, fetchFn } = await start()
    expect((await get('/api/browse?kind=movie&with_genres=99999')).statusCode).toBe(200)
    expect(new URL(String(fetchFn.mock.calls[0]?.[0])).searchParams.has('with_genres')).toBe(false)
  })

  it('caches each genre apart, and trending with a genre as popular', async () => {
    const { get, fetchFn } = await start()
    await get('/api/browse?kind=movie&genre=27')
    await get('/api/browse?kind=movie&genre=27&list=popular')
    await get('/api/browse?kind=movie&genre=35')
    await get('/api/browse?kind=movie&list=popular')
    expect(fetchFn).toHaveBeenCalledTimes(3)
  })

  it('filters the fixtures when there is no key', async () => {
    const service = createSearchService({})
    expect((await service.browse('movie', 'popular', 1, 18)).results.map((item) => item.title)).toEqual(['The Citadel'])
  })
})

describe('rating a TMDB title without importing it', () => {
  it('creates the work and the review in one call, once', async () => {
    const { app, get, put } = await start()
    const first = await put('/api/tmdb/movie/603/review', { rating: 5, text: 'Bom' })
    expect(first.statusCode).toBe(201)
    expect(first.json().work).toMatchObject({ title: 'Matrix', genres: ['Ação'], source: 'tmdb', externalId: '603' })

    const morty = await signUp(app, 'morty', 'Morty')
    const second = await put('/api/tmdb/movie/603/review', { rating: 3 }, morty.cookie)
    expect(second.json().work.id).toBe(first.json().work.id)

    const page = (await get('/api/tmdb/movie/603')).json()
    expect(page.reviews.map((review: { memberName: string }) => review.memberName).toSorted()).toEqual([
      'Morty',
      'Rick',
    ])
    expect((await get('/api/works')).json().works).toHaveLength(1)
  })

  it('keeps a film and a series with the same TMDB id apart', async () => {
    const { get, put } = await start()
    const film = await put('/api/tmdb/movie/603/watchlist', { status: 'want' })
    const series = await put('/api/tmdb/series/603/watchlist', { status: 'want' })
    expect(series.json().work).toMatchObject({
      kind: 'series',
      title: 'Série 603',
      genres: ['Ficção científica e Fantasia', 'Drama'],
    })
    expect(series.json().work.id).not.toBe(film.json().work.id)
    expect((await get('/api/tmdb/series/603')).json().watchStatus).toBe('want')
  })

  it('shows a title nobody rated yet without storing it', async () => {
    const { get } = await start()
    const response = await get('/api/tmdb/series/603')
    expect(response.json()).toMatchObject({ title: { title: 'Série 603' }, work: null, reviews: [], watchStatus: null })
    expect((await get('/api/works')).json().works).toHaveLength(0)
  })

  it('rejects unknown ids, path tricks and work data sent by the client', async () => {
    const { fetchFn, get, put } = await start()
    expect((await put('/api/tmdb/movie/404/review', { rating: 5 })).statusCode).toBe(404)
    expect((await put('/api/tmdb/movie/603%2F..%2F1/review', { rating: 5 })).statusCode).toBe(400)
    expect((await put('/api/tmdb/movie/603/review', { rating: 5, title: 'Falso' })).statusCode).toBe(400)
    expect(fetchFn).toHaveBeenCalledTimes(1)
    expect((await get('/api/works')).json().works).toHaveLength(0)
  })
})

describe('database from before series', () => {
  const OLD_SCHEMA = `
    CREATE TABLE members (id TEXT PRIMARY KEY, name TEXT NOT NULL, handle TEXT NOT NULL UNIQUE COLLATE NOCASE,
      password_hash TEXT NOT NULL, created_at TEXT NOT NULL);
    CREATE TABLE works (id TEXT PRIMARY KEY, kind TEXT NOT NULL CHECK (kind IN ('movie', 'game')), title TEXT NOT NULL,
      year INTEGER, genres TEXT NOT NULL DEFAULT '[]', synopsis TEXT NOT NULL DEFAULT '',
      cover_url TEXT NOT NULL DEFAULT '', created_by TEXT NOT NULL REFERENCES members(id),
      source TEXT CHECK (source IN ('tmdb', 'rawg')), external_id TEXT, created_at TEXT NOT NULL,
      CHECK ((source IS NULL) = (external_id IS NULL)), UNIQUE (source, external_id));
    CREATE TABLE reviews (id TEXT PRIMARY KEY, work_id TEXT NOT NULL REFERENCES works(id) ON DELETE CASCADE,
      member_id TEXT NOT NULL REFERENCES members(id) ON DELETE CASCADE, rating INTEGER NOT NULL,
      text TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL, updated_at TEXT NOT NULL, UNIQUE (work_id, member_id));
    INSERT INTO members VALUES ('m', 'Rick', 'rick', 'x', 't');
    INSERT INTO works VALUES ('w', 'movie', 'Antigo', 1999, '[]', '', '', 'm', 'tmdb', '603', 't');
    INSERT INTO reviews VALUES ('r', 'w', 'm', 5, 'ótimo', 't', 't');
  `

  it('is migrated once, keeping works and reviews', () => {
    const dir = mkdtempSync(join(tmpdir(), 'rickflix-'))
    const path = join(dir, 'old.db')
    try {
      const old = new DatabaseSync(path)
      old.exec(OLD_SCHEMA)
      old.close()

      const db = openDatabase(path)
      db.exec("INSERT INTO works VALUES ('s', 'series', 'S', NULL, '[]', '', '', 'm', 'tmdb', '603', 't')")
      db.close()

      const again = openDatabase(path)
      expect(again.prepare('SELECT id FROM works').all()).toHaveLength(2)
      expect(again.prepare('SELECT text FROM reviews').get()).toMatchObject({ text: 'ótimo' })
      expect(again.prepare('PRAGMA foreign_keys').get()).toMatchObject({ foreign_keys: 1 })
      expect(again.prepare('PRAGMA foreign_key_check').all()).toEqual([])
      again.close()
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })
})

describe('a stored work without a cover', () => {
  it('takes the cover from TMDB, and still answers when TMDB fails', async () => {
    const fetchFn = fakeTmdb()
    const { app, get } = await start(fetchFn)
    const cookie = (await signUp(app, 'morty', 'Morty')).cookie
    const payload = { kind: 'movie', title: 'Sem capa', year: 1999, source: 'tmdb', externalId: '603' }
    await app.inject({ method: 'POST', url: '/api/works/import', headers: { cookie }, payload })

    fetchFn.mockResolvedValueOnce(json({}, 500))
    expect((await get('/api/tmdb/movie/603')).json().title).toMatchObject({ title: 'Sem capa', coverUrl: '' })
    fetchFn.mockResolvedValueOnce(json({ ...movie, poster_path: '/capa.jpg' }))
    expect((await get('/api/tmdb/movie/603')).json().title).toMatchObject({
      title: 'Sem capa',
      coverUrl: 'https://image.tmdb.org/t/p/w342/capa.jpg',
    })
  })
})
