import cookie from '@fastify/cookie'
import cors from '@fastify/cors'
import helmet from '@fastify/helmet'
import rateLimit from '@fastify/rate-limit'
import Fastify, { type FastifyError, type FastifyInstance } from 'fastify'
import type { DatabaseSync } from 'node:sqlite'
import type { AppConfig } from './config.js'
import { openDatabase } from './db/database.js'
import { AppError } from './domain/errors.js'
import { authRoutes } from './http/routes/auth-routes.js'
import { catalogRoutes } from './http/routes/catalog-routes.js'
import { searchRoutes } from './http/routes/search-routes.js'
import { titleRoutes } from './http/routes/title-routes.js'
import { SESSION_COOKIE } from './http/session.js'
import { createSqliteRepositories } from './repositories/sqlite/sqlite-repositories.js'
import { createSearchService } from './search/create-search-service.js'
import type { FetchFn } from './search/search-provider.js'
import { AuthService } from './services/auth-service.js'
import { CatalogService } from './services/catalog-service.js'
import { ScryptPasswordHasher, type PasswordHasher } from './services/password-hasher.js'

export interface AppDependencies {
  config: AppConfig
  db?: DatabaseSync
  fetchFn?: FetchFn
  passwordHasher?: PasswordHasher
  /** Sign-up/login attempts per IP per 15 minutes (default 10). */
  authAttemptsPerWindow?: number
  logger?: boolean
}

const BODY_LIMIT_BYTES = 16 * 1024

export async function buildApp(deps: AppDependencies): Promise<FastifyInstance> {
  const { config } = deps
  const db = deps.db ?? openDatabase(config.databasePath)
  const repositories = createSqliteRepositories(db)
  const auth = new AuthService(
    repositories.members,
    repositories.sessions,
    deps.passwordHasher ?? new ScryptPasswordHasher(),
    {
      inviteCode: config.inviteCode,
      sessionTtlMs: config.sessionTtlMs,
    },
  )
  const catalog = new CatalogService(repositories.works, repositories.reviews, repositories.watchlist)
  const search = createSearchService(config, deps.fetchFn)

  const app = Fastify({
    bodyLimit: BODY_LIMIT_BYTES,
    trustProxy: toFastifyTrustProxy(config.trustProxy),
    logger:
      deps.logger === false
        ? false
        : {
            level: config.isProduction ? 'info' : 'debug',
            redact: ['req.headers.cookie', 'req.headers.authorization', 'res.headers["set-cookie"]'],
          },
  })

  // Only JSON bodies: a cross-site HTML form cannot send application/json without a CORS preflight.
  app.removeContentTypeParser('text/plain')

  await app.register(helmet, {
    contentSecurityPolicy: { directives: { defaultSrc: ["'none'"], frameAncestors: ["'none'"] } },
  })
  await app.register(cors, {
    origin: config.corsOrigin,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
  })
  await app.register(cookie)
  await app.register(rateLimit, { max: 120, timeWindow: '1 minute' })

  app.decorateRequest('member', null)
  app.addHook('onRequest', async (request) => {
    request.member = auth.authenticate(request.cookies[SESSION_COOKIE]) ?? null
  })

  app.setErrorHandler((error: FastifyError, request, reply) => {
    if (error instanceof AppError) {
      return reply.status(error.statusCode).send({
        error: { code: error.code, message: error.message, details: error.details },
      })
    }
    if (error.statusCode === 429) {
      return reply.status(429).send({ error: { code: 'RATE_LIMITED', message: 'Too many requests, try again later' } })
    }
    if (error.statusCode && error.statusCode >= 400 && error.statusCode < 500) {
      return reply
        .status(error.statusCode)
        .send({ error: { code: error.code ?? 'BAD_REQUEST', message: 'Bad request' } })
    }
    request.log.error({ err: error }, 'Unhandled error')
    return reply.status(500).send({ error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } })
  })

  app.setNotFoundHandler((_request, reply) =>
    reply.status(404).send({ error: { code: 'NOT_FOUND', message: 'Route not found' } }),
  )

  const cookieOptions = { secure: config.secureCookies }
  await app.register(
    async (api) => {
      api.get('/health', async () => ({ status: 'ok' }))
      await api.register(authRoutes, {
        auth,
        cookie: cookieOptions,
        attemptsPerWindow: deps.authAttemptsPerWindow ?? 10,
      })
      await api.register(searchRoutes, { search })
      await api.register(titleRoutes, { search, catalog, members: repositories.members })
      await api.register(catalogRoutes, { catalog, members: repositories.members })
    },
    { prefix: '/api' },
  )

  app.addHook('onClose', async () => {
    if (!deps.db) db.close()
  })

  return app
}

/** Hop count becomes "trust the first N hops" (same as proxy-addr); IP lists pass through. */
function toFastifyTrustProxy(
  value: AppConfig['trustProxy'],
): boolean | string[] | ((address: string, hop: number) => boolean) {
  if (typeof value === 'number') return (_address, hop) => hop < value
  return value
}
