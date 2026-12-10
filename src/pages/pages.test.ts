import { describe, expect, it } from 'vitest'
import { bestRatedByMember, memberHistory } from './profileData'
import { buildWatchlistRows } from './watchlistData'
import { REVIEWS, WORKS, review } from '../test/fixtures'
import type { WatchEntry } from '../domain/types'

describe('bestRatedByMember', () => {
  it("returns one member's ratings for one kind, best first", () => {
    const movies = bestRatedByMember(WORKS, REVIEWS, 'me', 'movie', 5)
    expect(movies.map((item) => item.work.id)).toEqual(['a', 'c'])
    expect(movies.map((item) => item.rating)).toEqual([5, 5])
  })

  it('returns games separately', () => {
    expect(bestRatedByMember(WORKS, REVIEWS, 'me', 'game', 5).map((item) => item.work.id)).toEqual(['b'])
  })

  it('returns an empty list for a member with no reviews', () => {
    expect(bestRatedByMember(WORKS, REVIEWS, 'carla', 'movie', 5)).toEqual([])
  })
})

describe('memberHistory', () => {
  it("lists one member's reviews newest first with their work", () => {
    const history = memberHistory(WORKS, REVIEWS, 'me')
    expect(history.map((item) => item.review.id)).toEqual(['5', '3', '1'])
    expect(history[0].work.title).toBe('Gama')
  })

  it('skips reviews of works that are not in the catalog', () => {
    const extra = [...REVIEWS, review('x', 'missing', 'me', 3)]
    expect(memberHistory(WORKS, extra, 'me').some((item) => item.review.id === 'x')).toBe(false)
  })
})

describe('watchlist rows', () => {
  const entries: WatchEntry[] = [
    { id: 'e1', memberId: 'me', workId: 'a', status: 'done', addedAt: '2026-01-01' },
    { id: 'e2', memberId: 'me', workId: 'b', status: 'want', addedAt: '2026-01-05' },
    { id: 'e3', memberId: 'me', workId: 'c', status: 'want', addedAt: '2026-01-02' },
    { id: 'e4', memberId: 'ana', workId: 'd', status: 'want', addedAt: '2026-01-03' },
  ]

  it("shows only the member's entries, pending first, then by date added", () => {
    const rows = buildWatchlistRows(WORKS, entries, 'me')
    expect(rows.map((row) => row.entry.id)).toEqual(['e3', 'e2', 'e1'])
  })

  it('leaves out works that were removed from the catalog', () => {
    const rows = buildWatchlistRows(
      WORKS,
      [...entries, { id: 'e5', memberId: 'me', workId: 'gone', status: 'want', addedAt: '2026-01-09' }],
      'me',
    )
    expect(rows.some((row) => row.entry.id === 'e5')).toBe(false)
  })
})
