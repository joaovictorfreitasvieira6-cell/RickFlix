import { describe, expect, it } from 'vitest'
import { importWorkSchema, registerSchema, reviewSchema, workDetailsSchema } from '../src/http/schemas.js'
import { loadConfig } from '../src/config.js'

describe('reviewSchema', () => {
  it.each([0, 6, 3.5, '4', null])('rejects rating %s', (rating) => {
    expect(reviewSchema.safeParse({ rating, text: '' }).success).toBe(false)
  })

  it('accepts 1 to 5 and defaults text to empty', () => {
    expect(reviewSchema.parse({ rating: 5 })).toEqual({ rating: 5, text: '' })
  })

  it('accepts 800 characters and rejects 801', () => {
    expect(reviewSchema.safeParse({ rating: 3, text: 'a'.repeat(800) }).success).toBe(true)
    expect(reviewSchema.safeParse({ rating: 3, text: 'a'.repeat(801) }).success).toBe(false)
  })

  it('rejects unknown fields such as memberId', () => {
    expect(reviewSchema.safeParse({ rating: 3, memberId: 'someone-else' }).success).toBe(false)
  })
})

describe('workDetailsSchema', () => {
  const valid = { kind: 'game', title: 'Space Cruiser', year: 2022 }

  it.each(['javascript:alert(1)', 'http://example.com/a.jpg', 'data:image/png;base64,AA', 'not a url'])(
    'rejects cover URL %s',
    (coverUrl) => {
      expect(workDetailsSchema.safeParse({ ...valid, coverUrl }).success).toBe(false)
    },
  )

  it('accepts an https cover URL or none', () => {
    expect(workDetailsSchema.safeParse({ ...valid, coverUrl: 'https://img.example.com/a.jpg' }).success).toBe(true)
    expect(workDetailsSchema.parse(valid).coverUrl).toBe('')
  })

  it('rejects an unknown kind and an empty title', () => {
    expect(workDetailsSchema.safeParse({ ...valid, kind: 'book' }).success).toBe(false)
    expect(workDetailsSchema.safeParse({ ...valid, title: '   ' }).success).toBe(false)
  })

  it('requires source and externalId for imports', () => {
    expect(importWorkSchema.safeParse(valid).success).toBe(false)
    expect(importWorkSchema.safeParse({ ...valid, source: 'rawg', externalId: '42' }).success).toBe(true)
  })
})

describe('registerSchema', () => {
  const valid = { inviteCode: 'x', name: 'Morty', handle: 'morty', password: '1234567890' }

  it('requires a password of at least 10 characters', () => {
    expect(registerSchema.safeParse({ ...valid, password: '123456789' }).success).toBe(false)
    expect(registerSchema.safeParse(valid).success).toBe(true)
  })

  it('rejects handles with spaces or symbols', () => {
    expect(registerSchema.safeParse({ ...valid, handle: 'mor ty' }).success).toBe(false)
    expect(registerSchema.safeParse({ ...valid, handle: '<script>' }).success).toBe(false)
  })
})

describe('loadConfig', () => {
  it('fails without an invite code and does not echo secret values', () => {
    expect(() => loadConfig({ TMDB_API_KEY: 'super-secret-key' })).toThrow(/INVITE_CODE/)
    try {
      loadConfig({ TMDB_API_KEY: 'super-secret-key', INVITE_CODE: 'short' })
    } catch (error) {
      expect(String(error)).not.toContain('super-secret-key')
    }
  })

  it('treats empty API keys as not set', () => {
    const config = loadConfig({ INVITE_CODE: 'long-enough-invite', TMDB_API_KEY: '', RAWG_API_KEY: '' })
    expect(config.tmdbApiKey).toBeUndefined()
    expect(config.rawgApiKey).toBeUndefined()
  })
})

describe('loadConfig hardening', () => {
  const base = { INVITE_CODE: 'long-enough-invite' }

  it('rejects TRUST_PROXY=true and parses hop counts and proxy IPs', () => {
    expect(() => loadConfig({ ...base, TRUST_PROXY: 'true' })).toThrow(/TRUST_PROXY/)
    expect(() => loadConfig({ ...base, TRUST_PROXY: 'not-an-ip' })).toThrow(/TRUST_PROXY/)
    expect(loadConfig({ ...base, TRUST_PROXY: '1' }).trustProxy).toBe(1)
    expect(loadConfig({ ...base, TRUST_PROXY: '127.0.0.1, 10.0.0.0/8' }).trustProxy).toEqual([
      '127.0.0.1',
      '10.0.0.0/8',
    ])
    expect(loadConfig(base).trustProxy).toBe(false)
  })

  it.each([
    '0.0.0.0/0',
    '::/0',
    '10.0.0.0/7',
    'fd00::/16',
    '10.0.0.0/33',
    '10.0.0.0/abc',
    '10.0.0.0/8/1',
    '127.0.0.1, 0.0.0.0/0',
  ])('rejects TRUST_PROXY range %s', (range) => {
    expect(() => loadConfig({ ...base, TRUST_PROXY: range })).toThrow(/TRUST_PROXY/)
  })

  it('accepts narrow proxy ranges', () => {
    expect(loadConfig({ ...base, TRUST_PROXY: '10.0.0.0/8,fd00::/64,::1' }).trustProxy).toEqual([
      '10.0.0.0/8',
      'fd00::/64',
      '::1',
    ])
  })

  it('requires an https frontend in production and marks cookies Secure for https', () => {
    expect(() => loadConfig({ ...base, NODE_ENV: 'production', CORS_ORIGIN: 'http://app.example.com' })).toThrow(
      /https/,
    )
    expect(loadConfig({ ...base, NODE_ENV: 'production', CORS_ORIGIN: 'https://app.example.com' }).secureCookies).toBe(
      true,
    )
    expect(loadConfig({ ...base, CORS_ORIGIN: 'https://app.example.com' }).secureCookies).toBe(true)
    expect(loadConfig(base).secureCookies).toBe(false)
  })
})
