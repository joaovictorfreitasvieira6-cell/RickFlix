import type { FastifyPluginAsync } from 'fastify'
import type { MemberRepository } from '../../repositories/interfaces.js'
import type { CatalogService } from '../../services/catalog-service.js'
import {
  importWorkSchema,
  parseInput,
  reviewListQuerySchema,
  reviewSchema,
  watchEntrySchema,
  watchlistQuerySchema,
  workDetailsSchema,
  workIdParamsSchema,
  workListQuerySchema,
} from '../schemas.js'
import { requireMember } from '../session.js'

export interface CatalogRoutesOptions {
  catalog: CatalogService
  members: MemberRepository
}

/** All routes here need a signed-in member. */
export const catalogRoutes: FastifyPluginAsync<CatalogRoutesOptions> = async (app, { catalog, members }) => {
  app.addHook('preHandler', async (request) => {
    requireMember(request)
  })

  app.get('/members', async () => ({ members: members.list() }))

  app.get('/works', async (request) => {
    const { kind } = parseInput(workListQuerySchema, request.query)
    return { works: catalog.listWorks(kind) }
  })

  app.get('/works/:workId', async (request) => {
    const { workId } = parseInput(workIdParamsSchema, request.params)
    return { work: catalog.getWork(workId) }
  })

  app.post('/works', async (request, reply) => {
    const details = parseInput(workDetailsSchema, request.body)
    const work = catalog.createWork(requireMember(request).id, details)
    return reply.status(201).send({ work })
  })

  app.post('/works/import', async (request, reply) => {
    const details = parseInput(importWorkSchema, request.body)
    const { item, created } = catalog.importWork(requireMember(request).id, details)
    return reply.status(created ? 201 : 200).send({ work: item, created })
  })

  app.get('/reviews', async (request) => {
    const filter = parseInput(reviewListQuerySchema, request.query)
    return { reviews: catalog.listReviews(filter) }
  })

  app.put('/works/:workId/review', async (request, reply) => {
    const { workId } = parseInput(workIdParamsSchema, request.params)
    const input = parseInput(reviewSchema, request.body)
    const { item, created } = catalog.saveReview(requireMember(request).id, workId, input)
    return reply.status(created ? 201 : 200).send({ review: item })
  })

  app.delete('/works/:workId/review', async (request, reply) => {
    const { workId } = parseInput(workIdParamsSchema, request.params)
    catalog.deleteReview(requireMember(request).id, workId)
    return reply.status(204).send()
  })

  app.get('/watchlist', async (request) => {
    const { memberId } = parseInput(watchlistQuerySchema, request.query)
    return { watchlist: catalog.listWatchlist(memberId ?? requireMember(request).id) }
  })

  app.put('/watchlist/:workId', async (request, reply) => {
    const { workId } = parseInput(workIdParamsSchema, request.params)
    const { status } = parseInput(watchEntrySchema, request.body)
    const { item, created } = catalog.saveWatchEntry(requireMember(request).id, workId, status)
    return reply.status(created ? 201 : 200).send({ entry: item })
  })

  app.delete('/watchlist/:workId', async (request, reply) => {
    const { workId } = parseInput(workIdParamsSchema, request.params)
    catalog.deleteWatchEntry(requireMember(request).id, workId)
    return reply.status(204).send()
  })
}
