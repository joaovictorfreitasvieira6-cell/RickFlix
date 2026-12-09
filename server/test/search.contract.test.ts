import { readFileSync } from 'node:fs'
import { describe, expect, it, vi } from 'vitest'
import type { FetchFn } from '../src/search/search-provider.js'
import { createTestApp, signUp, testConfig } from './helpers.js'

// The frontend reads this same file in src/search/search.contract.test.ts.
const contract = JSON.parse(readFileSync(new URL('../../contracts/search-response.json', import.meta.url), 'utf8'))

describe('GET /api/search contract with the frontend', () => {
  it('answers in the shape of contracts/search-response.json', async () => {
    const fetchFn = vi.fn<FetchFn>().mockResolvedValue(
      new Response(
        JSON.stringify({
          results: [
            {
              id: 603,
              title: 'The Matrix',
              release_date: '1999-03-31',
              genre_ids: [28, 878],
              overview: 'Neo.',
              poster_path: '/abc.jpg',
            },
            { id: 604, title: 'Sem data', release_date: '' },
          ],
        }),
      ),
    )
    const ctx = await createTestApp({ config: testConfig({ tmdbApiKey: 'test-key' }), fetchFn })
    const { cookie } = await signUp(ctx.app)
    const response = await ctx.app.inject({ url: '/api/search?kind=movie&q=matrix', headers: { cookie } })
    expect(response.json()).toEqual(contract)
    await ctx.app.close()
  })
})
