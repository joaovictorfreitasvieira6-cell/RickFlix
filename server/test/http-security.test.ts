import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createTestApp, type TestContext } from './helpers.js'

describe('HTTP security', () => {
  let ctx: TestContext

  beforeEach(async () => {
    ctx = await createTestApp()
  })
  afterEach(async () => {
    await ctx.app.close()
  })

  it('allows CORS with credentials only for the frontend origin', async () => {
    const allowed = await ctx.app.inject({
      method: 'OPTIONS',
      url: '/api/works',
      headers: { origin: 'http://localhost:5173', 'access-control-request-method': 'GET' },
    })
    expect(allowed.headers['access-control-allow-origin']).toBe('http://localhost:5173')
    expect(allowed.headers['access-control-allow-credentials']).toBe('true')

    const denied = await ctx.app.inject({
      method: 'OPTIONS',
      url: '/api/works',
      headers: { origin: 'https://evil.example', 'access-control-request-method': 'GET' },
    })
    expect(denied.headers['access-control-allow-origin']).not.toBe('https://evil.example')
    expect(denied.headers['access-control-allow-origin']).not.toBe('*')
  })

  it('sends secure headers', async () => {
    const response = await ctx.app.inject({ url: '/api/health' })
    expect(response.statusCode).toBe(200)
    expect(response.headers['x-content-type-options']).toBe('nosniff')
    expect(response.headers['content-security-policy']).toContain("default-src 'none'")
    expect(response.headers['x-powered-by']).toBeUndefined()
  })

  it('rejects oversized bodies', async () => {
    const response = await ctx.app.inject({
      method: 'POST',
      url: '/api/auth/login',
      payload: { handle: 'x', password: 'y'.repeat(20_000) },
    })
    expect(response.statusCode).toBe(413)
  })

  it('returns JSON 404 for unknown routes', async () => {
    const response = await ctx.app.inject({ url: '/api/nope' })
    expect(response.statusCode).toBe(404)
    expect(response.json().error.code).toBe('NOT_FOUND')
  })
})
