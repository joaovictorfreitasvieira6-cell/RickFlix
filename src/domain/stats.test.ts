import { describe, expect, it } from 'vitest'
import { averageForWork, averageRating, memberStats, ratingDistribution, roundRating, topRatedWorks } from './stats'
import { REVIEWS, WORKS, review } from '../test/fixtures'

describe('roundRating', () => {
  it('rounds to one decimal place', () => {
    expect(roundRating(4.46)).toBe(4.5)
    expect(roundRating(3)).toBe(3)
  })
})

describe('averageRating', () => {
  it('returns 0 when there are no reviews', () => {
    expect(averageRating([])).toBe(0)
  })

  it('averages the ratings and rounds to one decimal', () => {
    const reviews = [review('x', 'a', 'me', 5), review('y', 'a', 'ana', 4), review('z', 'a', 'bruno', 4)]
    expect(averageRating(reviews)).toBe(4.3)
  })
})

describe('averageForWork', () => {
  it('uses only the reviews of that work', () => {
    expect(averageForWork(REVIEWS, 'a')).toBe(4.5)
    expect(averageForWork(REVIEWS, 'b')).toBe(2)
  })

  it('is 0 for a work nobody has rated', () => {
    expect(averageForWork(REVIEWS, 'd')).toBe(0)
  })
})

describe('topRatedWorks', () => {
  it('orders by average rating and leaves out unrated works and other kinds', () => {
    const top = topRatedWorks(WORKS, REVIEWS, 'movie', 5).map((work) => work.id)
    expect(top).toEqual(['c', 'a'])
  })

  it('respects the limit', () => {
    expect(topRatedWorks(WORKS, REVIEWS, 'movie', 1).map((work) => work.id)).toEqual(['c'])
  })

  it('breaks ties by title', () => {
    const tied = [review('p', 'a', 'me', 4), review('q', 'c', 'me', 4)]
    expect(topRatedWorks(WORKS, tied, 'movie', 5).map((work) => work.id)).toEqual(['a', 'c'])
  })
})

describe('ratingDistribution', () => {
  it('counts reviews per star value', () => {
    expect(ratingDistribution(REVIEWS)).toEqual([0, 1, 0, 1, 3])
  })

  it('returns zeros when empty', () => {
    expect(ratingDistribution([])).toEqual([0, 0, 0, 0, 0])
  })
})

describe('memberStats', () => {
  it('summarises the reviews of one member', () => {
    const mine = REVIEWS.filter((item) => item.memberId === 'me')
    const stats = memberStats(mine, WORKS)
    expect(stats.reviewCount).toBe(3)
    expect(stats.averageGiven).toBe(4)
    expect(stats.kindCounts).toEqual({ movie: 2, series: 0, game: 1 })
  })

  it('picks the most frequent genre and breaks ties alphabetically', () => {
    const mine = REVIEWS.filter((item) => item.memberId === 'me')
    // Alfa has Drama and Ficção científica, Beta has Ação, Gama has Comédia: all tied at 1, so alphabetical.
    expect(memberStats(mine, WORKS).favouriteGenre).toBe('Ação')
  })

  it('has no favourite genre without reviews', () => {
    expect(memberStats([], WORKS)).toMatchObject({ reviewCount: 0, averageGiven: 0, favouriteGenre: null })
  })
})
