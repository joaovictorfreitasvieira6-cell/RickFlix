import { describe, expect, it } from 'vitest'
import { DEFAULT_FILTER, applyFilter, listGenres, listYears, queryCatalog, sortWorks } from './filters'
import { REVIEWS, WORKS } from '../test/fixtures'

describe('listGenres and listYears', () => {
  it('lists unique genres alphabetically', () => {
    expect(listGenres(WORKS)).toEqual(['Ação', 'Comédia', 'Drama', 'Ficção científica'])
  })

  it('lists unique years newest first', () => {
    expect(listYears(WORKS)).toEqual([2020, 2018, 2010])
  })
})

describe('applyFilter', () => {
  it('keeps everything with the default filter', () => {
    expect(applyFilter(WORKS, DEFAULT_FILTER)).toHaveLength(WORKS.length)
  })

  it('filters by kind', () => {
    expect(applyFilter(WORKS, { ...DEFAULT_FILTER, kind: 'game' }).map((w) => w.id)).toEqual(['b'])
  })

  it('filters by genre', () => {
    expect(applyFilter(WORKS, { ...DEFAULT_FILTER, genre: 'Drama' }).map((w) => w.id)).toEqual(['a', 'd'])
  })

  it('filters by year', () => {
    expect(applyFilter(WORKS, { ...DEFAULT_FILTER, year: 2020 }).map((w) => w.id)).toEqual(['a', 'c'])
  })

  it('combines filters with AND', () => {
    expect(
      applyFilter(WORKS, { ...DEFAULT_FILTER, kind: 'movie', year: 2020, genre: 'Drama' }).map((w) => w.id),
    ).toEqual(['a'])
  })

  it('returns nothing when no work matches', () => {
    expect(applyFilter(WORKS, { ...DEFAULT_FILTER, genre: 'Terror' })).toEqual([])
  })
})

describe('sortWorks', () => {
  it('sorts by rating, highest first, with unrated works last', () => {
    expect(sortWorks(WORKS, REVIEWS, 'rating-desc').map((w) => w.id)).toEqual(['c', 'a', 'b', 'd'])
  })

  it('sorts by rating, lowest first', () => {
    expect(sortWorks(WORKS, REVIEWS, 'rating-asc').map((w) => w.id)).toEqual(['d', 'b', 'a', 'c'])
  })

  it('sorts by year, newest first, then title', () => {
    expect(sortWorks(WORKS, REVIEWS, 'year-desc').map((w) => w.id)).toEqual(['a', 'c', 'b', 'd'])
  })

  it('sorts by title', () => {
    expect(sortWorks(WORKS, REVIEWS, 'title-asc').map((w) => w.title)).toEqual(['Alfa', 'Beta', 'Delta', 'Gama'])
  })

  it('does not change the original array', () => {
    const original = [...WORKS]
    sortWorks(WORKS, REVIEWS, 'title-asc')
    expect(WORKS).toEqual(original)
  })
})

describe('queryCatalog', () => {
  it('filters then sorts', () => {
    const result = queryCatalog(WORKS, REVIEWS, { ...DEFAULT_FILTER, kind: 'movie', sort: 'rating-asc' })
    expect(result.map((w) => w.id)).toEqual(['d', 'a', 'c'])
  })
})
