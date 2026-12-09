import { describe, expect, it } from 'vitest'
import { normaliseText, searchWorks } from './search'
import { WORKS } from '../test/fixtures'

describe('normaliseText', () => {
  it('ignores case, accents and extra spaces', () => {
    expect(normaliseText('  Ficção   Científica ')).toBe('ficcao cientifica')
  })
})

describe('searchWorks', () => {
  it('keeps everything for an empty query', () => {
    expect(searchWorks(WORKS, '   ')).toHaveLength(WORKS.length)
  })

  it('matches the title, ignoring case and accents', () => {
    expect(searchWorks(WORKS, 'ALFA').map((work) => work.id)).toEqual(['a'])
  })

  it('matches genres and synopsis too', () => {
    expect(searchWorks(WORKS, 'ficcao').map((work) => work.id)).toEqual(['a'])
  })

  it('requires every word of the query', () => {
    expect(searchWorks(WORKS, 'alfa beta')).toEqual([])
  })
})
