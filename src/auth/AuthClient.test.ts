import { describe, expect, it, vi } from 'vitest'
import { AuthClient, type FetchLike } from './AuthClient'
import { AuthError, SERVER_OFF_MESSAGE } from './authErrors'

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

describe('AuthClient', () => {
  it('sends credentials with the request so the session cookie is used', async () => {
    const fetchImpl = vi.fn<FetchLike>(async () => json(200, { member: { id: '1', name: 'Ana', handle: 'ana' } }))
    await new AuthClient('', fetchImpl).currentMember()
    expect(fetchImpl.mock.calls[0][1]).toMatchObject({ credentials: 'include' })
  })

  it('calls the same origin under /api', async () => {
    const fetchImpl = vi.fn<FetchLike>(async () => json(200, { member: { id: '1', name: 'Ana', handle: 'ana' } }))
    await new AuthClient('', fetchImpl).currentMember()
    expect(fetchImpl.mock.calls[0][0]).toBe('/api/auth/me')
  })

  it('returns the signed-in member on login', async () => {
    const fetchImpl = vi.fn<FetchLike>(async () => json(200, { member: { id: '1', name: 'Ana', handle: 'ana' } }))
    const member = await new AuthClient('', fetchImpl).login({ handle: 'ana', password: 'senha-de-teste' })
    expect(member).toEqual({ id: '1', name: 'Ana', handle: 'ana' })
    expect(JSON.parse(String(fetchImpl.mock.calls[0][1]?.body))).toEqual({ handle: 'ana', password: 'senha-de-teste' })
  })

  it('maps a server error code to a Portuguese message', async () => {
    const fetchImpl = vi.fn<FetchLike>(async () => json(401, { error: { code: 'INVALID_CREDENTIALS', message: 'x' } }))
    const client = new AuthClient('', fetchImpl)
    await expect(client.login({ handle: 'ana', password: 'errada-errada' })).rejects.toThrow(
      'Usuário ou senha incorretos.',
    )
  })

  it('maps an invite error and a rate limit to clear messages', async () => {
    const invite = new AuthClient(
      '',
      vi.fn<FetchLike>(async () => json(403, { error: { code: 'INVALID_INVITE', message: 'x' } })),
    )
    await expect(
      invite.register({ inviteCode: 'x'.repeat(12), name: 'A', handle: 'ana', password: 'senha-de-teste' }),
    ).rejects.toThrow('Código de convite inválido.')
    const limited = new AuthClient(
      '',
      vi.fn<FetchLike>(async () => json(429, { error: { code: 'RATE_LIMITED', message: 'x' } })),
    )
    await expect(limited.login({ handle: 'ana', password: 'senha-de-teste' })).rejects.toThrow('Muitas tentativas')
  })

  it('reports the server as off when the network fails', async () => {
    const down = vi.fn<FetchLike>(async () => {
      throw new TypeError('Failed to fetch')
    })
    const error = await new AuthClient('', down)
      .login({ handle: 'ana', password: 'senha-de-teste' })
      .catch((caught: unknown) => caught)
    expect(error).toBeInstanceOf(AuthError)
    expect((error as AuthError).code).toBe('NETWORK')
    expect((error as Error).message).toBe(SERVER_OFF_MESSAGE)
  })

  it('treats 401 on /auth/me as signed out, not as an error', async () => {
    const fetchImpl = vi.fn<FetchLike>(async () => json(401, { error: { code: 'UNAUTHENTICATED', message: 'x' } }))
    expect(await new AuthClient('', fetchImpl).currentMember()).toBeNull()
  })

  it('does not store the password or any token in the browser', async () => {
    const setItem = vi.spyOn(Storage.prototype, 'setItem')
    const fetchImpl = vi.fn<FetchLike>(async () => json(200, { member: { id: '1', name: 'Ana', handle: 'ana' } }))
    await new AuthClient('', fetchImpl).login({ handle: 'ana', password: 'senha-de-teste' })
    expect(setItem).not.toHaveBeenCalled()
    setItem.mockRestore()
  })
})

describe('AuthClient when the server is down behind the proxy', () => {
  it('treats 502, 503 and 504 as "server off", not as a wrong request', async () => {
    for (const status of [502, 503, 504]) {
      const down = vi.fn<FetchLike>(async () => new Response('Bad Gateway', { status }))
      const error = await new AuthClient('', down).currentMember().catch((caught: unknown) => caught)
      expect((error as AuthError).code).toBe('NETWORK')
      expect((error as Error).message).toBe(SERVER_OFF_MESSAGE)
    }
  })
})
