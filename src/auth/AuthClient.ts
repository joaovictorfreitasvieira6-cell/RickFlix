import type { AuthMember, LoginInput, RegisterInput } from './authTypes'
import { AuthError, SERVER_OFF_MESSAGE, messageForCode } from './authErrors'

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>

const UNREACHABLE_STATUSES = new Set([502, 503, 504])

/**
 * Talks to /api/auth. The session lives in an httpOnly cookie set by the server, so this client never
 * stores a password or a token. Requests use credentials: 'include' so the cookie is sent.
 */
export class AuthClient {
  private readonly baseUrl: string
  private readonly fetchImpl: FetchLike

  constructor(baseUrl: string, fetchImpl: FetchLike = (input, init) => fetch(input, init)) {
    this.baseUrl = baseUrl
    this.fetchImpl = fetchImpl
  }

  register(input: RegisterInput): Promise<AuthMember> {
    return this.send<{ member: AuthMember }>('POST', '/auth/register', input).then((body) => body.member)
  }

  login(input: LoginInput): Promise<AuthMember> {
    return this.send<{ member: AuthMember }>('POST', '/auth/login', input).then((body) => body.member)
  }

  async logout(): Promise<void> {
    await this.send<void>('POST', '/auth/logout')
  }

  /** The signed-in member, or null when nobody is signed in (401). Other failures throw. */
  async currentMember(): Promise<AuthMember | null> {
    try {
      const body = await this.send<{ member: AuthMember }>('GET', '/auth/me')
      return body.member
    } catch (caught) {
      if (caught instanceof AuthError && caught.status === 401) return null
      throw caught
    }
  }

  private async send<T>(method: string, path: string, body?: unknown): Promise<T> {
    let response: Response
    try {
      response = await this.fetchImpl(`${this.baseUrl}/api${path}`, {
        method,
        credentials: 'include',
        headers:
          body === undefined
            ? { Accept: 'application/json' }
            : { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
      })
    } catch {
      throw new AuthError(SERVER_OFF_MESSAGE, 'NETWORK', 0)
    }
    // The dev proxy answers 502-504 when the API server is down: that is "server off", not a bad request.
    if (UNREACHABLE_STATUSES.has(response.status)) throw new AuthError(SERVER_OFF_MESSAGE, 'NETWORK', response.status)
    if (response.status === 204) return undefined as T
    const json: unknown = await response.json().catch(() => null)
    if (!response.ok) {
      const error = (json as { error?: { code?: string; message?: string } } | null)?.error
      throw new AuthError(
        messageForCode(error?.code, 'Não foi possível concluir. Tente de novo.'),
        error?.code ?? 'UNKNOWN',
        response.status,
      )
    }
    return json as T
  }
}
