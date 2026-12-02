import type { FastifyPluginAsync } from 'fastify'
import type { SearchService } from '../../search/search-provider.js'
import { parseInput, searchQuerySchema } from '../schemas.js'
import { requireMember } from '../session.js'

export const searchRoutes: FastifyPluginAsync<{ search: SearchService }> = async (app, { search }) => {
  // Signed-in only and rate limited, so nobody outside the group spends the API quota.
  app.get('/search', { config: { rateLimit: { max: 30, timeWindow: '1 minute' } } }, async (request) => {
    requireMember(request)
    const { kind, q } = parseInput(searchQuerySchema, request.query)
    return { results: await search.search(kind, q) }
  })
}
