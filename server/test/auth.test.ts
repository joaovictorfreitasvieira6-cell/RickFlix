import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { INVITE_CODE, PASSWORD, createTestApp, sessionCookie, signUp, type TestContext } from './helpers.js'

describe('auth', () => {
  let ctx: TestContext

  beforeEach(async () => {
    ctx = await createTestApp()
  })
  afterEach(async () => {
    await ctx.app.close()
  })

  it('rejects sign-up with a wrong invite code', async () => {
    const response = await ctx.app.inject({
      method: 'POST',
      url: '/api/auth/register',
      payload: { inviteCode: 'wrong-code-000000', name: 'Jerry', handle: 'jerry', password: PASSWORD },
    })
    expect(response.statusCode).toBe(403)
    expect(response.json().error.code).toBe('INVALID_INVITE')
  })

  it('signs up with an httpOnly, SameSite=Strict session cookie', async () => {
    const response = await ctx.app.inject({
      method: 'POST',
      url: '/api/auth/register',
      payload: { inviteCode: INVITE_CODE, name: 'Rick', handle: 'rick', password: PASSWORD },
    })
    expect(response.statusCode).toBe(201)
    const cookie = response.cookies.find((item) => item.name === 'rickflix_session')
    expect(cookie).toMatchObject({ httpOnly: true, sameSite: 'Strict', path: '/api' })
    expect(response.body).not.toContain(cookie?.value)
  })

  it('stores only a salted scrypt hash, never the password', async () => {
    await signUp(ctx.app)
    const row = ctx.db.prepare('SELECT password_hash FROM members').get() as { password_hash: string }
    expect(row.password_hash).toMatch(/^scrypt\$/)
    expect(row.password_hash).not.toContain(PASSWORD)
  })

  it('stores only a hash of the session token', async () => {
    const { cookie } = await signUp(ctx.app)
    const token = cookie.split('=')[1]
    const row = ctx.db.prepare('SELECT token_hash FROM sessions').get() as { token_hash: string }
    expect(row.token_hash).not.toBe(token)
  })

  it('rejects a duplicate handle, case-insensitively', async () => {
    await signUp(ctx.app, 'rick')
    await expect(signUp(ctx.app, 'RICK')).rejects.toThrow(/HANDLE_TAKEN/)
  })

  it('logs in and returns the member from /me', async () => {
    await signUp(ctx.app)
    const login = await ctx.app.inject({
      method: 'POST',
      url: '/api/auth/login',
      payload: { handle: 'rick', password: PASSWORD },
    })
    expect(login.statusCode).toBe(200)
    const me = await ctx.app.inject({ url: '/api/auth/me', headers: { cookie: sessionCookie(login) } })
    expect(me.json().member.handle).toBe('rick')
    expect(me.json().member.passwordHash).toBeUndefined()
  })

  it('gives the same error for a wrong password and an unknown handle', async () => {
    await signUp(ctx.app)
    const wrongPassword = await ctx.app.inject({
      method: 'POST',
      url: '/api/auth/login',
      payload: { handle: 'rick', password: 'wrong password!' },
    })
    const unknownHandle = await ctx.app.inject({
      method: 'POST',
      url: '/api/auth/login',
      payload: { handle: 'nobody', password: 'wrong password!' },
    })
    expect(wrongPassword.statusCode).toBe(401)
    expect(unknownHandle.statusCode).toBe(401)
    expect(wrongPassword.json()).toEqual(unknownHandle.json())
  })

  it('blocks protected routes without a valid session', async () => {
    for (const url of ['/api/works', '/api/members', '/api/watchlist', '/api/search?kind=movie&q=portal']) {
      const response = await ctx.app.inject({ url })
      expect(response.statusCode, url).toBe(401)
    }
    const forged = await ctx.app.inject({ url: '/api/works', headers: { cookie: 'rickflix_session=forged' } })
    expect(forged.statusCode).toBe(401)
  })

  it('invalidates the session on logout', async () => {
    const { cookie } = await signUp(ctx.app)
    const logout = await ctx.app.inject({ method: 'POST', url: '/api/auth/logout', headers: { cookie } })
    expect(logout.statusCode).toBe(204)
    const after = await ctx.app.inject({ url: '/api/auth/me', headers: { cookie } })
    expect(after.statusCode).toBe(401)
  })

  it('rejects expired sessions', async () => {
    const { cookie } = await signUp(ctx.app)
    ctx.db.prepare("UPDATE sessions SET expires_at = '2000-01-01T00:00:00.000Z'").run()
    const response = await ctx.app.inject({ url: '/api/auth/me', headers: { cookie } })
    expect(response.statusCode).toBe(401)
  })

  it('rate limits login attempts', async () => {
    const limited = await createTestApp({ authAttemptsPerWindow: 3 })
    const attempt = () =>
      limited.app.inject({ method: 'POST', url: '/api/auth/login', payload: { handle: 'x', password: 'y' } })
    for (let i = 0; i < 3; i++) expect((await attempt()).statusCode).toBe(401)
    const blocked = await attempt()
    expect(blocked.statusCode).toBe(429)
    expect(blocked.json().error.code).toBe('RATE_LIMITED')
    await limited.app.close()
  })

  it('rejects text/plain bodies (no form-based CSRF)', async () => {
    const response = await ctx.app.inject({
      method: 'POST',
      url: '/api/auth/login',
      headers: { 'content-type': 'text/plain' },
      payload: JSON.stringify({ handle: 'rick', password: PASSWORD }),
    })
    expect(response.statusCode).toBe(415)
  })
})

describe('handle race', () => {
  it('turns a UNIQUE violation on insert into HANDLE_TAKEN (409)', async () => {
    const { db } = await createTestApp()
    const { SqliteMemberRepository } = await import('../src/repositories/sqlite/sqlite-repositories.js')
    const members = new SqliteMemberRepository(db)
    members.create({ name: 'Rick', handle: 'rick', passwordHash: 'x' })
    expect(() => members.create({ name: 'Rick C-137', handle: 'RICK', passwordHash: 'y' })).toThrow(
      expect.objectContaining({ statusCode: 409, code: 'HANDLE_TAKEN' }),
    )
  })
})

describe('rate limit behind a proxy', () => {
  it('ignores client-spoofed X-Forwarded-For entries with TRUST_PROXY=1', async () => {
    const { testConfig } = await import('./helpers.js')
    const ctx = await createTestApp({ config: testConfig({ trustProxy: 1 }), authAttemptsPerWindow: 2 })
    // The proxy appends the real client IP (9.9.9.9); the attacker controls only the first entry.
    const attempt = (spoofed: string) =>
      ctx.app.inject({
        method: 'POST',
        url: '/api/auth/login',
        headers: { 'x-forwarded-for': `${spoofed}, 9.9.9.9` },
        payload: { handle: 'x', password: 'y' },
      })
    expect((await attempt('1.1.1.1')).statusCode).toBe(401)
    expect((await attempt('2.2.2.2')).statusCode).toBe(401)
    expect((await attempt('3.3.3.3')).statusCode).toBe(429)
    await ctx.app.close()
  })
})
