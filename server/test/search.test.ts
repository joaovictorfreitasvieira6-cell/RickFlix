import { describe, expect, it, vi } from 'vitest'
import { buildApp } from '../src/app.js'
import { openDatabase } from '../src/db/database.js'
import { createSearchService } from '../src/search/create-search-service.js'
import type { FetchFn } from '../src/search/search-provider.js'
import { ScryptPasswordHasher } from '../src/services/password-hasher.js'
import { createTestApp, signUp, testConfig } from './helpers.js'

const TMDB_KEY = 'tmdb-secret-key-abc'
const RAWG_KEY = 'rawg-secret-key-xyz'

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })

describe('search service', () => {
  it('uses fixtures when keys are missing', async () => {
    const fetchFn = vi.fn<FetchFn>()
    const service = createSearchService({}, fetchFn)
    const movies = await service.search('movie', 'portal')
    expect(movies.length).toBeGreaterThan(0)
    expect(movies.every((m) => m.kind === 'movie')).toBe(true)
    expect(await service.search('game', 'cruiser')).toHaveLength(1)
    expect(fetchFn).not.toHaveBeenCalled()
  })

  it('normalizes TMDB results', async () => {
    const fetchFn = vi.fn<FetchFn>().mockResolvedValue(
      jsonResponse({
        results: [{ id: 603, title: 'The Matrix', release_date: '1999-03-31', genre_ids: [28, 878], overview: 'Neo.', poster_path: '/abc.jpg' }],
      }),
    )
    const [movie] = await createSearchService({ tmdbApiKey: TMDB_KEY }, fetchFn).search('movie', 'matrix')
    expect(movie).toEqual({
      source: 'tmdb',
      externalId: '603',
      kind: 'movie',
      title: 'The Matrix',
      year: 1999,
      genres: ['Ação', 'Ficção científica'],
      synopsis: 'Neo.',
      coverUrl: 'https://image.tmdb.org/t/p/w342/abc.jpg',
    })
    const calledUrl = String(fetchFn.mock.calls[0]?.[0])
    expect(calledUrl).toMatch(/^https:\/\/api\.themoviedb\.org\//)
    expect(new URL(calledUrl).searchParams.get('query')).toBe('matrix')
    expect(new URL(calledUrl).searchParams.get('language')).toBe('pt-BR')
  })

  it('names every TMDB genre in Portuguese and titles untitled movies', async () => {
    const genreIds = [28, 12, 16, 35, 80, 99, 18, 10751, 14, 36, 27, 10402, 9648, 10749, 878, 10770, 53, 10752, 37]
    const fetchFn = vi.fn<FetchFn>().mockResolvedValue(jsonResponse({ results: [{ id: 1, genre_ids: [...genreIds, 999999] }] }))
    const [movie] = await createSearchService({ tmdbApiKey: TMDB_KEY }, fetchFn).search('movie', 'qualquer')
    expect(movie?.title).toBe('Sem título')
    expect(movie?.genres).toEqual([
      'Ação', 'Aventura', 'Animação', 'Comédia', 'Crime', 'Documentário', 'Drama', 'Família', 'Fantasia', 'História',
      'Terror', 'Música', 'Mistério', 'Romance', 'Ficção científica', 'Cinema TV', 'Thriller', 'Guerra', 'Faroeste',
    ])
  })

  it('normalizes RAWG results and drops non-https covers', async () => {
    const fetchFn = vi.fn<FetchFn>().mockResolvedValue(
      jsonResponse({
        results: [
          { id: 3498, name: 'GTA V', released: '2013-09-17', genres: [{ name: 'Action' }], background_image: 'https://media.rawg.io/x.jpg' },
          { id: 1, name: 'Old', released: null, genres: [], background_image: 'javascript:alert(1)' },
        ],
      }),
    )
    const games = await createSearchService({ rawgApiKey: RAWG_KEY }, fetchFn).search('game', 'gta')
    expect(games[0]).toMatchObject({ source: 'rawg', externalId: '3498', year: 2013, genres: ['Action'], coverUrl: 'https://media.rawg.io/x.jpg' })
    expect(games[1]).toMatchObject({ year: null, coverUrl: '' })
  })
})

describe('GET /api/search', () => {
  it('returns normalized fixture results to a signed-in member', async () => {
    const ctx = await createTestApp()
    const { cookie } = await signUp(ctx.app)
    const response = await ctx.app.inject({ url: '/api/search?kind=game&q=racer', headers: { cookie } })
    expect(response.statusCode).toBe(200)
    expect(response.json().results[0]).toMatchObject({ source: 'rawg', kind: 'game' })
    await ctx.app.close()
  })

  it('validates kind and query length', async () => {
    const ctx = await createTestApp()
    const { cookie } = await signUp(ctx.app)
    expect((await ctx.app.inject({ url: '/api/search?kind=book&q=abc', headers: { cookie } })).statusCode).toBe(400)
    expect((await ctx.app.inject({ url: '/api/search?kind=movie&q=a', headers: { cookie } })).statusCode).toBe(400)
    await ctx.app.close()
  })

  it('never exposes API keys, even when the provider fails', async () => {
    const fetchFn = vi.fn<FetchFn>().mockRejectedValue(new Error(`connect failed for key=${TMDB_KEY}`))
    const app = await buildApp({
      config: testConfig({ tmdbApiKey: TMDB_KEY, rawgApiKey: RAWG_KEY }),
      db: openDatabase(':memory:'),
      fetchFn,
      passwordHasher: new ScryptPasswordHasher({ N: 2 ** 10, r: 8, p: 1 }),
      logger: false,
    })
    const { cookie } = await signUp(app)
    const response = await app.inject({ url: '/api/search?kind=movie&q=matrix', headers: { cookie } })
    expect(response.statusCode).toBe(502)
    expect(response.json().error.code).toBe('SEARCH_PROVIDER_ERROR')
    expect(response.body).not.toContain(TMDB_KEY)
    expect(JSON.stringify(response.headers)).not.toContain(TMDB_KEY)
    await app.close()
  })

  it('maps provider HTTP errors to 502', async () => {
    const fetchFn = vi.fn<FetchFn>().mockResolvedValue(jsonResponse({ status_message: 'Invalid API key' }, 401))
    const service = createSearchService({ rawgApiKey: RAWG_KEY }, fetchFn)
    await expect(service.search('game', 'zelda')).rejects.toMatchObject({ statusCode: 502 })
  })
})
