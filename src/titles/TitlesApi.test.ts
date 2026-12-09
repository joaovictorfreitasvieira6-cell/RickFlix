import { describe, expect, it, vi } from 'vitest'
import { HttpTitlesApi, type FetchLike } from './TitlesApi'

const ok = () => ({ ok: true, status: 200, json: async () => ({ results: [], page: 1, totalPages: 1 }) })

describe('HttpTitlesApi.browse', () => {
  it('sends the genre and reuses the answer', async () => {
    const fetchImpl = vi.fn<FetchLike>(async () => ok())
    const api = new HttpTitlesApi('', fetchImpl)
    await api.browse('movie', 'popular', 1, 27)
    await api.browse('movie', 'popular', 1, 27)
    expect(fetchImpl).toHaveBeenCalledTimes(1)
    expect(fetchImpl.mock.calls[0]?.[0]).toBe('/api/browse?kind=movie&list=popular&page=1&genre=27')
  })

  it('asks again after a failure', async () => {
    const fetchImpl = vi.fn<FetchLike>(async () => ok())
    fetchImpl.mockResolvedValueOnce({ ok: false, status: 429, json: async () => ({}) })
    const api = new HttpTitlesApi('', fetchImpl)
    await expect(api.browse('movie', 'popular', 1)).rejects.toThrow('Muitos pedidos')
    await expect(api.browse('movie', 'popular', 1)).resolves.toMatchObject({ page: 1 })
  })
})

describe('HttpTitlesApi titles', () => {
  it('uses the RAWG address for games and the TMDB one for the rest', async () => {
    const fetchImpl = vi.fn<FetchLike>(async () => ok())
    const api = new HttpTitlesApi('', fetchImpl)
    await api.title('game', '22511')
    await api.title('series', '603')
    expect(fetchImpl.mock.calls.map((call) => call[0])).toEqual(['/api/rawg/22511', '/api/tmdb/series/603'])
  })
})
