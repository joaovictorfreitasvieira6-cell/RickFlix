import { afterEach, describe, expect, it, vi } from 'vitest'
import { createSearchService } from '../src/search/create-search-service.js'
import { RawgCatalog } from '../src/search/rawg-provider.js'
import type { FetchFn } from '../src/search/search-provider.js'
import { createTestApp, signUp, testConfig, type TestContext } from './helpers.js'

const KEY = 'rawg-secret-key-xyz'

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status })

const game = (id: number, name: string, extra: object = {}) => ({
  id,
  name,
  released: '2017-03-03',
  added: 5000,
  genres: [{ name: 'RPG', slug: 'role-playing-games-rpg' }],
  background_image: `https://media.rawg.io/media/games/${id}.jpg`,
  ...extra,
})

const zelda = game(22511, 'Zelda')

/** Answers like RAWG for the paths the server uses; id 404 does not exist. */
const fakeRawg = (results: object[] = [zelda]) =>
  vi.fn<FetchFn>(async (input) => {
    const { pathname } = new URL(String(input))
    if (pathname === '/api/games/404') return json({ detail: 'Not found.' }, 404)
    if (pathname === '/api/games') return json({ count: 100, results })
    return json({
      ...zelda,
      description_raw: 'An open world.\n\nEspañol\nUn mundo abierto.',
      platforms: [{ platform: { name: 'Nintendo Switch' } }, { platform: { name: 'Wii U' } }],
    })
  })

const sent = (fetchFn: ReturnType<typeof fakeRawg>, call = 0) =>
  Object.fromEntries(new URL(String(fetchFn.mock.calls[call]?.[0])).searchParams)

let ctx: TestContext | undefined
afterEach(async () => {
  await ctx?.app.close()
  ctx = undefined
})

async function start(fetchFn = fakeRawg()) {
  ctx = await createTestApp({ config: testConfig({ rawgApiKey: KEY }), fetchFn })
  const app = ctx.app
  const rick = await signUp(app, 'rick', 'Rick')
  const get = (url: string, cookie = rick.cookie) => app.inject({ url, headers: { cookie } })
  const put = (url: string, payload: object, cookie = rick.cookie) =>
    app.inject({ method: 'PUT', url, headers: { cookie }, payload })
  return { fetchFn, app, get, put }
}

describe('GET /api/browse?kind=game', () => {
  it('asks for popular games and returns resized covers', async () => {
    const { get, fetchFn } = await start()
    const response = await get('/api/browse?kind=game&list=popular&page=2')
    expect(response.json()).toMatchObject({
      page: 2,
      totalPages: 3,
      results: [
        {
          source: 'rawg',
          kind: 'game',
          externalId: '22511',
          genres: ['RPG'],
          coverUrl: 'https://media.rawg.io/media/resize/640/-/games/22511.jpg',
        },
      ],
    })
    expect(sent(fetchFn)).toMatchObject({ ordering: '-added', page: '2', exclude_additions: 'true' })
    expect(response.body).not.toContain(KEY)
  })

  it('looks at recent releases for "em alta"', async () => {
    const fetchFn = fakeRawg()
    await new RawgCatalog(KEY, fetchFn, () => new Date('2026-12-08T12:00:00Z')).browse('trending', 1)
    expect(sent(fetchFn)).toMatchObject({ ordering: '-added', dates: '2026-06-08,2026-12-08' })
  })

  it('puts a floor under "mais bem avaliados"', async () => {
    const { get, fetchFn } = await start(fakeRawg([game(1, 'Obscuro', { added: 2 }), zelda]))
    const response = await get('/api/browse?kind=game&list=top_rated')
    expect(sent(fetchFn)).toMatchObject({ ordering: '-metacritic', metacritic: '75,100' })
    expect(response.json().results.map((item: { title: string }) => item.title)).toEqual(['Zelda'])
  })

  it('drops adult games and games without a RAWG cover', async () => {
    const { get } = await start(
      fakeRawg([
        game(1, 'Adulto', { tags: [{ slug: 'hentai' }] }),
        game(2, 'Adulto 2', { esrb_rating: { slug: 'adults-only' } }),
        game(3, 'Sem capa', { background_image: null }),
        game(4, 'Fora do CDN', { background_image: 'https://example.com/a.jpg' }),
        zelda,
      ]),
    )
    expect((await get('/api/browse?kind=game')).json().results).toHaveLength(1)
  })

  it.each([
    ['role-playing-games-rpg', { genres: 'role-playing-games-rpg' }],
    ['horror', { tags: 'horror' }],
  ])('filters by the category %s', async (category, expected) => {
    const { get, fetchFn } = await start()
    expect((await get(`/api/browse?kind=game&list=popular&genre=${category}`)).statusCode).toBe(200)
    expect(sent(fetchFn)).toMatchObject(expected)
  })

  it('refuses categories it does not know and ignores free filters', async () => {
    const { get, fetchFn } = await start()
    for (const query of [
      'kind=game&genre=nudity',
      'kind=game&genre=4',
      'kind=game&genre=action,indie',
      'kind=game&genre=',
      'kind=game&genre=toString',
      'kind=movie&genre=action',
      'kind=movie&genre=horror',
    ]) {
      expect((await get(`/api/browse?${query}`)).statusCode, query).toBe(400)
    }
    expect(fetchFn).not.toHaveBeenCalled()
    await get('/api/browse?kind=game&tags=nsfw&genres=x&ordering=name')
    expect(sent(fetchFn)).toMatchObject({ ordering: '-added' })
    expect(sent(fetchFn)).not.toHaveProperty('tags')
    expect(sent(fetchFn)).not.toHaveProperty('genres')
  })

  it('caches a list, but not a failure', async () => {
    const fetchFn = fakeRawg()
    fetchFn.mockResolvedValueOnce(json({}, 500))
    const { get } = await start(fetchFn)
    expect((await get('/api/browse?kind=game')).statusCode).toBe(502)
    expect((await get('/api/browse?kind=game')).statusCode).toBe(200)
    expect((await get('/api/browse?kind=game')).statusCode).toBe(200)
    expect(fetchFn).toHaveBeenCalledTimes(2)
  })

  it('filters the fixtures when there is no key', async () => {
    const result = await createSearchService({}).browse('game', 'popular', 1, 'racing')
    expect(result.results.map((item) => item.title)).toEqual(['Blips and Chitz Racer'])
  })
})

describe('game search', () => {
  it('asks for precise matches and puts fan projects out', async () => {
    const fetchFn = fakeRawg([game(1, 'zelda de fã', { added: 1 }), zelda])
    const results = await new RawgCatalog(KEY, fetchFn).search('zelda')
    expect(sent(fetchFn)).toMatchObject({ search: 'zelda', search_precise: 'true' })
    expect(results.map((item) => item.title)).toEqual(['Zelda'])
  })

  it('still finds a little known game when nothing else matches', async () => {
    const results = await new RawgCatalog(KEY, fakeRawg([game(1, 'Raro', { added: 1 })])).search('raro')
    expect(results.map((item) => item.title)).toEqual(['Raro'])
  })
})

describe('rating a RAWG game without importing it', () => {
  it('shows an unrated game with synopsis and platforms, storing nothing', async () => {
    const { get } = await start()
    const page = (await get('/api/rawg/22511')).json()
    expect(page).toMatchObject({
      title: { title: 'Zelda', synopsis: 'An open world.', platforms: ['Nintendo Switch', 'Wii U'] },
      work: null,
      reviews: [],
      watchStatus: null,
    })
    expect((await get('/api/works')).json().works).toHaveLength(0)
  })

  it('creates the work on the first review or list entry, once', async () => {
    const { app, get, put } = await start()
    const first = await put('/api/rawg/22511/watchlist', { status: 'want' })
    expect(first.statusCode).toBe(201)
    expect(first.json().work).toMatchObject({
      source: 'rawg',
      kind: 'game',
      externalId: '22511',
      synopsis: 'An open world.',
    })
    const morty = await signUp(app, 'morty', 'Morty')
    const second = await put('/api/rawg/22511/review', { rating: 4, text: 'Bom' }, morty.cookie)
    expect(second.json().work.id).toBe(first.json().work.id)
    expect((await get('/api/works')).json().works).toHaveLength(1)
    expect((await get('/api/rawg/22511')).json()).toMatchObject({
      watchStatus: 'want',
      reviews: [{ memberName: 'Morty', rating: 4 }],
      title: { platforms: ['Nintendo Switch', 'Wii U'] },
    })
  })

  it('refuses unknown ids, path tricks, client data and no session', async () => {
    const { app, fetchFn, put } = await start()
    expect((await put('/api/rawg/404/review', { rating: 5 })).statusCode).toBe(404)
    expect((await put('/api/rawg/1%2F..%2F2/review', { rating: 5 })).statusCode).toBe(400)
    expect((await put('/api/rawg/22511/review', { rating: 5, title: 'Falso' })).statusCode).toBe(400)
    expect((await app.inject({ url: '/api/rawg/22511' })).statusCode).toBe(401)
    expect(fetchFn).toHaveBeenCalledTimes(1)
  })
})
