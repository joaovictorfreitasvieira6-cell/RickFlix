import { describe, expect, it } from 'vitest'
import { MAX_COVER_URL_LENGTH, MAX_UPLOADED_IMAGE_LENGTH, coverProblem, isSafeImageUrl } from './cover'

const DEV = true
const PROD = false
const SMALL_IMAGE = 'data:image/png;base64,iVBORw0KGgo='

describe('isSafeImageUrl in production mode', () => {
  it('accepts https addresses and uploaded raster images', () => {
    expect(isSafeImageUrl('https://images.example.com/capa.jpg', PROD)).toBe(true)
    expect(isSafeImageUrl(SMALL_IMAGE, PROD)).toBe(true)
    expect(isSafeImageUrl('data:image/jpeg;base64,/9j/AAA', PROD)).toBe(true)
  })

  it('refuses plain http, even on localhost', () => {
    expect(isSafeImageUrl('http://localhost:5173/capa.png', PROD)).toBe(false)
    expect(isSafeImageUrl('http://127.0.0.1/capa.png', PROD)).toBe(false)
    expect(isSafeImageUrl('http://example.com/capa.png', PROD)).toBe(false)
  })
})

describe('isSafeImageUrl in development mode', () => {
  it('accepts http only for localhost and 127.0.0.1', () => {
    expect(isSafeImageUrl('http://localhost:5173/capa.png', DEV)).toBe(true)
    expect(isSafeImageUrl('http://127.0.0.1/capa.png', DEV)).toBe(true)
    expect(isSafeImageUrl('http://example.com/capa.png', DEV)).toBe(false)
  })

  it('still refuses scripts and non-image data', () => {
    expect(isSafeImageUrl('javascript:alert(1)', DEV)).toBe(false)
    expect(isSafeImageUrl('data:text/html;base64,PGgxPg==', DEV)).toBe(false)
  })
})

describe('isSafeImageUrl refuses unsafe input in both modes', () => {
  it('refuses javascript: addresses', () => {
    expect(isSafeImageUrl('javascript:alert(1)', PROD)).toBe(false)
    expect(isSafeImageUrl('JAVASCRIPT:alert(1)', PROD)).toBe(false)
  })

  it('refuses data URLs that are not raster images', () => {
    expect(isSafeImageUrl('data:text/html;base64,PGgxPg==', PROD)).toBe(false)
    expect(isSafeImageUrl('data:image/svg+xml;base64,PHN2Zz4=', PROD)).toBe(false)
    expect(isSafeImageUrl('data:image/png;base64,', PROD)).toBe(false)
  })

  it('refuses malformed addresses and other schemes', () => {
    expect(isSafeImageUrl('https://', PROD)).toBe(false)
    expect(isSafeImageUrl('not a url', PROD)).toBe(false)
    expect(isSafeImageUrl('ftp://example.com/a.png', PROD)).toBe(false)
    expect(isSafeImageUrl('', PROD)).toBe(false)
  })
})

describe('size limits', () => {
  it('refuses an uploaded image larger than 512 KB of text, and accepts one at the limit', () => {
    const prefix = 'data:image/png;base64,'
    const atLimit = prefix + 'A'.repeat(MAX_UPLOADED_IMAGE_LENGTH - prefix.length)
    const overLimit = atLimit + 'A'
    expect(isSafeImageUrl(atLimit, PROD)).toBe(true)
    expect(isSafeImageUrl(overLimit, PROD)).toBe(false)
    expect(coverProblem(overLimit, PROD)).toMatch(/grande demais \(máximo 512 KB\)/)
  })

  it('refuses a link longer than 2048 characters, and accepts one at the limit', () => {
    const base = 'https://images.example.com/'
    const atLimit = base + 'a'.repeat(MAX_COVER_URL_LENGTH - base.length)
    expect(isSafeImageUrl(atLimit, PROD)).toBe(true)
    expect(isSafeImageUrl(atLimit + 'a', PROD)).toBe(false)
    expect(coverProblem(atLimit + 'a', PROD)).toMatch(/longo demais \(máximo 2048 caracteres\)/)
  })
})

describe('coverProblem messages', () => {
  it('explains an unsafe address in Portuguese', () => {
    expect(coverProblem('javascript:alert(1)', PROD)).toBe(
      'A capa deve ser uma imagem enviada ou um endereço https://.',
    )
  })

  it('returns null for a safe cover', () => {
    expect(coverProblem('https://images.example.com/capa.jpg', PROD)).toBeNull()
  })
})
