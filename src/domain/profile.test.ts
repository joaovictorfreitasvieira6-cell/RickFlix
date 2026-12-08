import { describe, expect, it } from 'vitest'
import {
  MAX_NAME_LENGTH,
  TOP_LIMIT,
  bestRatedByMember,
  hasManualTop,
  isImageFile,
  normalizeTopIds,
  topWorksFor,
  validateDisplayName,
} from './profile'
import { REVIEWS, WORKS } from '../test/fixtures'
import type { Member } from './types'

const me: Member = { id: 'me', name: 'Você', handle: 'voce' }

describe('normalizeTopIds', () => {
  it('keeps only works of the requested kind, without repeats, in the given order', () => {
    expect(normalizeTopIds(['b', 'a', 'a', 'c', 'zzz'], WORKS, 'movie')).toEqual(['a', 'c'])
  })

  it('stops at the top limit', () => {
    const many = Array.from({ length: 8 }, (_, index) => `m${index}`)
    const movies = Array.from({ length: 8 }, (_, index) => ({ ...WORKS[0], id: `m${index}`, title: `M${index}` }))
    expect(normalizeTopIds(many, movies, 'movie')).toHaveLength(TOP_LIMIT)
  })
})

describe('topWorksFor', () => {
  it('uses the member picks in their order', () => {
    const member = { ...me, topMovieIds: ['c', 'a'] }
    expect(topWorksFor(member, WORKS, REVIEWS, 'movie').map((work) => work.id)).toEqual(['c', 'a'])
    expect(hasManualTop(member, WORKS, 'movie')).toBe(true)
  })

  it('falls back to the member best rated works when there are no picks', () => {
    // "me" rated Alfa 5 and Gama 5 among movies; ties are sorted by title.
    expect(topWorksFor(me, WORKS, REVIEWS, 'movie').map((work) => work.id)).toEqual(['a', 'c'])
    expect(hasManualTop(me, WORKS, 'movie')).toBe(false)
  })

  it('ignores picks that point to works of another kind and falls back', () => {
    const member = { ...me, topGameIds: ['a'] }
    expect(topWorksFor(member, WORKS, REVIEWS, 'game').map((work) => work.id)).toEqual(['b'])
    expect(hasManualTop(member, WORKS, 'game')).toBe(false)
  })
})

describe('bestRatedByMember', () => {
  it('returns the member ratings of one kind, best first', () => {
    expect(bestRatedByMember(WORKS, REVIEWS, 'me', 'game', 5).map((item) => item.work.id)).toEqual(['b'])
  })
})

describe('isImageFile', () => {
  it('accepts common image types and rejects documents', () => {
    expect(isImageFile({ type: 'image/png' })).toBe(true)
    expect(isImageFile({ type: 'image/jpeg' })).toBe(true)
    expect(isImageFile({ type: 'application/pdf' })).toBe(false)
    expect(isImageFile({ type: 'text/html' })).toBe(false)
    expect(isImageFile({ type: '' })).toBe(false)
  })
})

describe('validateDisplayName', () => {
  it('requires a name and a limited length', () => {
    expect(validateDisplayName('   ')).toMatch(/nome/)
    expect(validateDisplayName('x'.repeat(MAX_NAME_LENGTH + 1))).toMatch(/máximo/)
    expect(validateDisplayName('Ana')).toBeNull()
  })
})
