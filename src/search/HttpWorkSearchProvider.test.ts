import { describe, expect, it, vi } from 'vitest'
import { HttpWorkSearchProvider, baseUrlFromEnv, isExternalWorkResult, type FetchLike } from './HttpWorkSearchProvider'
import { WorkSearchError } from './WorkSearchProvider'

const validItem = {
  source: 'tmdb',
  externalId: '603',
  kind: 'movie',
  title: 'Matrix',
  year: 1999,
  genres: ['Ação'],
  synopsis: 'x',
  coverUrl: '',
}

function fakeFetch(body: unknown, init: { ok?: boolean; status?: number } = {}) {
  return vi.fn(async () => ({ ok: init.ok ?? true, status: init.status ?? 200, json: async () => body }))
}

describe('HttpWorkSearchProvider', () => {
  it('calls the proxy with the kind and an encoded query, and never a TMDB or RAWG address', async () => {
    const fetchImpl = fakeFetch({ results: [] })
    const provider = new HttpWorkSearchProvider('https://api.grupo.test', fetchImpl as unknown as FetchLike)
    await provider.search('movie', ' Interestelar & cia ')
    const calls = fetchImpl.mock.calls as unknown as Array<[string]>
    const url = String(calls[0][0])
    expect(url).toBe('https://api.grupo.test/api/search?kind=movie&q=Interestelar+%26+cia')
    expect(url).not.toMatch(/themoviedb|rawg\.io/)
  })

  it('returns only well-formed results and drops malformed items', async () => {
    const provider = new HttpWorkSearchProvider(
      '',
      fakeFetch({ results: [validItem, { title: 'sem id' }, null, 'x'] }) as unknown as FetchLike,
    )
    const results = await provider.search('movie', 'matrix')
    expect(results).toHaveLength(1)
    expect(results[0].title).toBe('Matrix')
  })

  it('returns an empty list when the proxy answers with something other than a list', async () => {
    const provider = new HttpWorkSearchProvider('', fakeFetch({ error: 'x' }) as unknown as FetchLike)
    expect(await provider.search('game', 'x')).toEqual([])
  })

  it('throws a WorkSearchError with a safe message when the proxy answers with an error', async () => {
    const provider = new HttpWorkSearchProvider('', fakeFetch(null, { ok: false, status: 502 }) as unknown as FetchLike)
    await expect(provider.search('movie', 'x')).rejects.toBeInstanceOf(WorkSearchError)
    await expect(provider.search('movie', 'x')).rejects.toThrow('erro 502')
  })

  it('throws a WorkSearchError when the network fails', async () => {
    const failing = (async () => {
      throw new TypeError('Failed to fetch')
    }) as unknown as FetchLike
    const provider = new HttpWorkSearchProvider('', failing)
    await expect(provider.search('movie', 'x')).rejects.toThrow('Não foi possível falar com o servidor')
  })
})

describe('baseUrlFromEnv', () => {
  it('trims trailing slashes and treats a missing value as the same origin', () => {
    expect(baseUrlFromEnv('https://api.grupo.test/')).toBe('https://api.grupo.test')
    expect(baseUrlFromEnv(undefined)).toBe('')
  })
})

describe('isExternalWorkResult', () => {
  it('rejects unknown sources and kinds', () => {
    expect(isExternalWorkResult({ ...validItem, source: 'imdb' })).toBe(false)
    expect(isExternalWorkResult({ ...validItem, kind: 'book' })).toBe(false)
    expect(isExternalWorkResult(validItem)).toBe(true)
  })
})
