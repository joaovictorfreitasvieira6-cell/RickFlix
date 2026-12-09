import { describe, expect, it } from 'vitest'
import { FakeWorkSearchProvider } from './FakeWorkSearchProvider'

describe('FakeWorkSearchProvider', () => {
  it('filters by kind and by title, ignoring case', async () => {
    const fake = new FakeWorkSearchProvider()
    expect((await fake.search('movie', 'MATRIX')).map((item) => item.externalId)).toEqual(['603'])
    expect(await fake.search('game', 'matrix')).toEqual([])
  })
})
