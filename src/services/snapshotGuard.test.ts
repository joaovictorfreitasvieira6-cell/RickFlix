import { describe, expect, it } from 'vitest'
import { sanitizeSnapshot } from './snapshotGuard'
import { SEED_DATA } from '../data/seed'

const clone = () => JSON.parse(JSON.stringify(SEED_DATA))

describe('sanitizeSnapshot', () => {
  it('keeps the sample data unchanged', () => {
    expect(sanitizeSnapshot(clone())).toEqual(SEED_DATA)
  })

  it('keeps the import origin (source and externalId) of an imported work', () => {
    const data = clone()
    data.works[0].source = 'tmdb'
    data.works[0].externalId = '603'
    const work = sanitizeSnapshot(data)!.works.find((item) => item.id === 'interstellar')!
    expect(work).toMatchObject({ source: 'tmdb', externalId: '603' })
  })

  it('drops an unknown import source but keeps the work', () => {
    const data = clone()
    data.works[0].source = 'imdb'
    const work = sanitizeSnapshot(data)!.works.find((item) => item.id === 'interstellar')!
    expect(work.source).toBeUndefined()
  })

  it('rejects a top level that is not usable', () => {
    expect(sanitizeSnapshot(null)).toBeNull()
    expect(sanitizeSnapshot({ ...clone(), reviews: 'no' })).toBeNull()
    expect(sanitizeSnapshot({ ...clone(), members: [] })).toBeNull()
  })

  it('drops reviews with out-of-range, fractional or non-numeric ratings', () => {
    const data = clone()
    data.reviews[0].rating = 9
    data.reviews[1].rating = 2.5
    data.reviews[2].rating = '5'
    const ids = sanitizeSnapshot(data)!.reviews.map((item) => item.id)
    expect(ids).not.toContain('r1')
    expect(ids).not.toContain('r2')
    expect(ids).not.toContain('r3')
  })

  it('drops works with an unknown kind or non-numeric year', () => {
    const data = clone()
    data.works[0].kind = 'book'
    data.works[1].year = 'dois mil'
    const ids = sanitizeSnapshot(data)!.works.map((work) => work.id)
    expect(ids).not.toContain('interstellar')
    expect(ids).not.toContain('rdr2')
  })

  it('drops watchlist entries with an unknown status or invalid date', () => {
    const data = clone()
    data.watchlist[0].status = 'maybe'
    data.watchlist[1].addedAt = 'não é data'
    expect(sanitizeSnapshot(data)!.watchlist.map((item) => item.id)).toEqual(['w3'])
  })

  it('clears an unsafe cover address but keeps the work', () => {
    const data = clone()
    data.works[0].coverUrl = 'javascript:alert(1)'
    const work = sanitizeSnapshot(data)!.works.find((item) => item.id === 'interstellar')
    expect(work).toBeDefined()
    expect(work!.coverUrl).toBe('')
  })

  it('drops reviews and list entries that point to missing members or works', () => {
    const data = clone()
    data.reviews.push({
      id: 'x1',
      workId: 'nao-existe',
      memberId: 'me',
      rating: 4,
      text: '',
      createdAt: '2026-01-01T00:00:00.000Z',
    })
    data.reviews.push({
      id: 'x2',
      workId: 'hades',
      memberId: 'fantasma',
      rating: 4,
      text: '',
      createdAt: '2026-01-01T00:00:00.000Z',
    })
    data.watchlist.push({
      id: 'x3',
      memberId: 'me',
      workId: 'nao-existe',
      status: 'want',
      addedAt: '2026-01-01T00:00:00.000Z',
    })
    const result = sanitizeSnapshot(data)!
    const ids = [...result.reviews.map((item) => item.id), ...result.watchlist.map((item) => item.id)]
    expect(ids).not.toContain('x1')
    expect(ids).not.toContain('x2')
    expect(ids).not.toContain('x3')
  })

  it('keeps only one review per member and work', () => {
    const data = clone()
    const first = data.reviews[0]
    data.reviews.push({ ...first, id: 'duplicada' })
    const same = sanitizeSnapshot(data)!.reviews.filter(
      (item) => item.workId === first.workId && item.memberId === first.memberId,
    )
    expect(same).toHaveLength(1)
  })

  it('ignores extra fields it does not know about', () => {
    const data = clone()
    data.members[0].isAdmin = true
    const me = sanitizeSnapshot(data)!.members[0] as unknown as Record<string, unknown>
    expect('isAdmin' in me).toBe(false)
  })
})
