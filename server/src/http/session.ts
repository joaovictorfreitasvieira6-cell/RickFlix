import type { FastifyReply, FastifyRequest } from 'fastify'
import { unauthorized } from '../domain/errors.js'
import type { Member } from '../domain/types.js'

declare module 'fastify' {
  interface FastifyRequest {
    member: Member | null
  }
}

export const SESSION_COOKIE = 'rickflix_session'

export interface CookieOptions {
  secure: boolean
}

/**
 * httpOnly: unreadable from JavaScript (XSS cannot steal it).
 * SameSite=Strict: never sent on cross-site requests (CSRF).
 * Secure in production: only over HTTPS.
 */
export function setSessionCookie(reply: FastifyReply, token: string, expiresAt: Date, options: CookieOptions) {
  reply.setCookie(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'strict',
    secure: options.secure,
    path: '/api',
    expires: expiresAt,
  })
}

export function clearSessionCookie(reply: FastifyReply, options: CookieOptions) {
  reply.clearCookie(SESSION_COOKIE, { httpOnly: true, sameSite: 'strict', secure: options.secure, path: '/api' })
}

export function requireMember(request: FastifyRequest): Member {
  if (!request.member) throw unauthorized()
  return request.member
}
