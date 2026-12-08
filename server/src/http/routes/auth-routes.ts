import type { FastifyPluginAsync } from 'fastify'
import type { AuthService } from '../../services/auth-service.js'
import { loginSchema, parseInput, registerSchema } from '../schemas.js'
import {
  SESSION_COOKIE,
  clearSessionCookie,
  requireMember,
  setSessionCookie,
  type CookieOptions,
} from '../session.js'

export interface AuthRoutesOptions {
  auth: AuthService
  cookie: CookieOptions
  /** Max sign-up/login attempts per IP per 15 minutes. */
  attemptsPerWindow: number
}

export const authRoutes: FastifyPluginAsync<AuthRoutesOptions> = async (app, { auth, cookie, attemptsPerWindow }) => {
  const strictLimit = { rateLimit: { max: attemptsPerWindow, timeWindow: '15 minutes' } }

  app.post('/auth/register', { config: strictLimit }, async (request, reply) => {
    const input = parseInput(registerSchema, request.body)
    const session = await auth.register(input)
    setSessionCookie(reply, session.token, session.expiresAt, cookie)
    return reply.status(201).send({ member: session.member })
  })

  app.post('/auth/login', { config: strictLimit }, async (request, reply) => {
    const input = parseInput(loginSchema, request.body)
    const session = await auth.login(input)
    setSessionCookie(reply, session.token, session.expiresAt, cookie)
    return { member: session.member }
  })

  app.post('/auth/logout', async (request, reply) => {
    auth.logout(request.cookies[SESSION_COOKIE])
    clearSessionCookie(reply, cookie)
    return reply.status(204).send()
  })

  app.get('/auth/me', async (request) => ({ member: requireMember(request) }))
}
