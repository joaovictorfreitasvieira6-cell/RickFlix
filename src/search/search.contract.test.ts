import { describe, expect, it } from 'vitest'
import response from '../../contracts/search-response.json'
import { HttpWorkSearchProvider, type FetchLike } from './HttpWorkSearchProvider'

// server/test/search.contract.test.ts asserts that GET /api/search produces this same file.
describe('search contract with the server', () => {
  it('keeps every result the server sends, including an unknown year', async () => {
    const fetchImpl: FetchLike = async () => ({ ok: true, status: 200, json: async () => response })
    const results = await new HttpWorkSearchProvider('', fetchImpl).search('movie', 'matrix')
    expect(results).toEqual(response.results)
  })
})
