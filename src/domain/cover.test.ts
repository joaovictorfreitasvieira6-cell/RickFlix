import { describe, expect, it } from 'vitest'
import { isSafeImageUrl } from './cover'

describe('isSafeImageUrl', () => {
  it('accepts https addresses', () => {
    expect(isSafeImageUrl('https://images.example.com/capa.jpg')).toBe(true)
  })

  it('accepts uploaded raster images as data URLs', () => {
    expect(isSafeImageUrl('data:image/png;base64,iVBORw0KGgo=')).toBe(true)
    expect(isSafeImageUrl('data:image/jpeg;base64,/9j/AAA')).toBe(true)
  })

  it('accepts plain http only for localhost', () => {
    expect(isSafeImageUrl('http://localhost:5173/capa.png')).toBe(true)
    expect(isSafeImageUrl('http://127.0.0.1/capa.png')).toBe(true)
    expect(isSafeImageUrl('http://example.com/capa.png')).toBe(false)
  })

  it('refuses javascript: addresses', () => {
    expect(isSafeImageUrl('javascript:alert(1)')).toBe(false)
    expect(isSafeImageUrl('JAVASCRIPT:alert(1)')).toBe(false)
  })

  it('refuses data URLs that are not raster images', () => {
    expect(isSafeImageUrl('data:text/html;base64,PGgxPg==')).toBe(false)
    expect(isSafeImageUrl('data:image/svg+xml;base64,PHN2Zz4=')).toBe(false)
    expect(isSafeImageUrl('data:image/png;base64,')).toBe(false)
  })

  it('refuses malformed addresses and other schemes', () => {
    expect(isSafeImageUrl('https://')).toBe(false)
    expect(isSafeImageUrl('not a url')).toBe(false)
    expect(isSafeImageUrl('ftp://example.com/a.png')).toBe(false)
    expect(isSafeImageUrl('')).toBe(false)
  })
})
