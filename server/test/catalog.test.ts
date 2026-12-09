import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createTestApp, sampleWork, signUp, type TestContext } from './helpers.js'

describe('catalog', () => {
  let ctx: TestContext
  let rick: { memberId: string; cookie: string }
  let morty: { memberId: string; cookie: string }

  beforeEach(async () => {
    ctx = await createTestApp()
    rick = await signUp(ctx.app, 'rick', 'Rick')
    morty = await signUp(ctx.app, 'morty', 'Morty')
  })
  afterEach(async () => {
    await ctx.app.close()
  })

  const createWork = async (cookie: string) => {
    const response = await ctx.app.inject({
      method: 'POST',
      url: '/api/works',
      headers: { cookie },
      payload: sampleWork,
    })
    expect(response.statusCode).toBe(201)
    return response.json().work as { id: string; createdBy: string }
  }

  const putReview = (cookie: string, workId: string, payload: object) =>
    ctx.app.inject({ method: 'PUT', url: `/api/works/${workId}/review`, headers: { cookie }, payload })

  describe('works', () => {
    it('creates a work owned by the session member and lists it', async () => {
      const work = await createWork(rick.cookie)
      expect(work.createdBy).toBe(rick.memberId)
      const list = await ctx.app.inject({ url: '/api/works?kind=movie', headers: { cookie: morty.cookie } })
      expect(list.json().works).toHaveLength(1)
    })

    it('returns 404 for an unknown work and 400 for a malformed id', async () => {
      const unknown = await ctx.app.inject({
        url: '/api/works/00000000-0000-4000-8000-000000000000',
        headers: { cookie: rick.cookie },
      })
      expect(unknown.statusCode).toBe(404)
      const malformed = await ctx.app.inject({ url: "/api/works/1' OR '1'='1", headers: { cookie: rick.cookie } })
      expect(malformed.statusCode).toBe(400)
    })

    it('stores SQL-looking titles as plain text', async () => {
      const title = "Robert'); DROP TABLE works;--"
      const response = await ctx.app.inject({
        method: 'POST',
        url: '/api/works',
        headers: { cookie: rick.cookie },
        payload: { ...sampleWork, title },
      })
      expect(response.json().work.title).toBe(title)
      const list = await ctx.app.inject({ url: '/api/works', headers: { cookie: rick.cookie } })
      expect(list.json().works).toHaveLength(1)
    })
  })

  describe('import deduplication', () => {
    const imported = { ...sampleWork, source: 'tmdb', externalId: '603' }
    const importWork = (cookie: string) =>
      ctx.app.inject({ method: 'POST', url: '/api/works/import', headers: { cookie }, payload: imported })

    it('creates on first import and returns the same work afterwards', async () => {
      const first = await importWork(rick.cookie)
      const second = await importWork(morty.cookie)
      expect(first.statusCode).toBe(201)
      expect(first.json().created).toBe(true)
      expect(second.statusCode).toBe(200)
      expect(second.json().created).toBe(false)
      expect(second.json().work.id).toBe(first.json().work.id)
      expect(second.json().work.createdBy).toBe(rick.memberId)
      const list = await ctx.app.inject({ url: '/api/works', headers: { cookie: rick.cookie } })
      expect(list.json().works).toHaveLength(1)
    })

    it('treats the same externalId from another source as a different work', async () => {
      await importWork(rick.cookie)
      const other = await ctx.app.inject({
        method: 'POST',
        url: '/api/works/import',
        headers: { cookie: rick.cookie },
        payload: { ...imported, kind: 'game', source: 'rawg' },
      })
      expect(other.statusCode).toBe(201)
    })

    it('handles concurrent imports of the same item', async () => {
      const results = await Promise.all([importWork(rick.cookie), importWork(morty.cookie), importWork(rick.cookie)])
      expect(new Set(results.map((r) => r.json().work.id)).size).toBe(1)
      expect(results.filter((r) => r.statusCode === 201)).toHaveLength(1)
    })
  })

  describe('reviews', () => {
    it('upserts one review per member and work', async () => {
      const work = await createWork(rick.cookie)
      const first = await putReview(rick.cookie, work.id, { rating: 3, text: 'Ok' })
      const second = await putReview(rick.cookie, work.id, { rating: 5, text: 'Better on rewatch' })
      expect(first.statusCode).toBe(201)
      expect(second.statusCode).toBe(200)
      expect(second.json().review.id).toBe(first.json().review.id)

      const reviews = await ctx.app.inject({ url: `/api/reviews?workId=${work.id}`, headers: { cookie: morty.cookie } })
      expect(reviews.json().reviews).toHaveLength(1)
      expect(reviews.json().reviews[0]).toMatchObject({ rating: 5, text: 'Better on rewatch', memberId: rick.memberId })
    })

    it('keeps reviews from different members separate and visible to friends', async () => {
      const work = await createWork(rick.cookie)
      await putReview(rick.cookie, work.id, { rating: 4 })
      await putReview(morty.cookie, work.id, { rating: 2 })
      const reviews = await ctx.app.inject({ url: `/api/reviews?workId=${work.id}`, headers: { cookie: rick.cookie } })
      expect(reviews.json().reviews).toHaveLength(2)
    })

    it('ignores any attempt to write as another member', async () => {
      const work = await createWork(rick.cookie)
      const response = await putReview(morty.cookie, work.id, { rating: 1, memberId: rick.memberId })
      expect(response.statusCode).toBe(400)
      const reviews = await ctx.app.inject({
        url: `/api/reviews?memberId=${rick.memberId}`,
        headers: { cookie: rick.cookie },
      })
      expect(reviews.json().reviews).toHaveLength(0)
    })

    it('rejects invalid ratings and long texts', async () => {
      const work = await createWork(rick.cookie)
      expect((await putReview(rick.cookie, work.id, { rating: 6 })).statusCode).toBe(400)
      expect((await putReview(rick.cookie, work.id, { rating: 3, text: 'x'.repeat(801) })).statusCode).toBe(400)
    })

    it('returns 404 when reviewing a missing work', async () => {
      const response = await putReview(rick.cookie, '00000000-0000-4000-8000-000000000000', { rating: 3 })
      expect(response.statusCode).toBe(404)
    })

    it('deletes only the own review', async () => {
      const work = await createWork(rick.cookie)
      await putReview(rick.cookie, work.id, { rating: 4 })
      const byMorty = await ctx.app.inject({
        method: 'DELETE',
        url: `/api/works/${work.id}/review`,
        headers: { cookie: morty.cookie },
      })
      expect(byMorty.statusCode).toBe(404)
      const byRick = await ctx.app.inject({
        method: 'DELETE',
        url: `/api/works/${work.id}/review`,
        headers: { cookie: rick.cookie },
      })
      expect(byRick.statusCode).toBe(204)
    })
  })

  describe('watchlist', () => {
    it('adds, updates and removes entries for the session member', async () => {
      const work = await createWork(rick.cookie)
      const add = await ctx.app.inject({
        method: 'PUT',
        url: `/api/watchlist/${work.id}`,
        headers: { cookie: rick.cookie },
        payload: { status: 'want' },
      })
      expect(add.statusCode).toBe(201)
      const done = await ctx.app.inject({
        method: 'PUT',
        url: `/api/watchlist/${work.id}`,
        headers: { cookie: rick.cookie },
        payload: { status: 'done' },
      })
      expect(done.statusCode).toBe(200)
      expect(done.json().entry.status).toBe('done')

      const friendView = await ctx.app.inject({
        url: `/api/watchlist?memberId=${rick.memberId}`,
        headers: { cookie: morty.cookie },
      })
      expect(friendView.json().watchlist).toHaveLength(1)
      const ownView = await ctx.app.inject({ url: '/api/watchlist', headers: { cookie: morty.cookie } })
      expect(ownView.json().watchlist).toHaveLength(0)

      const remove = await ctx.app.inject({
        method: 'DELETE',
        url: `/api/watchlist/${work.id}`,
        headers: { cookie: rick.cookie },
      })
      expect(remove.statusCode).toBe(204)
    })

    it('rejects an unknown status', async () => {
      const work = await createWork(rick.cookie)
      const response = await ctx.app.inject({
        method: 'PUT',
        url: `/api/watchlist/${work.id}`,
        headers: { cookie: rick.cookie },
        payload: { status: 'maybe' },
      })
      expect(response.statusCode).toBe(400)
    })
  })
})
