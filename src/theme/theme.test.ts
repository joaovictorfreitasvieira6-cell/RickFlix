import { describe, expect, it } from 'vitest'
import { DEFAULT_THEME, THEMES, parseTheme, wallpaperStyle } from './theme'

describe('parseTheme', () => {
  it('accepts the three modes', () => {
    for (const theme of THEMES) expect(parseTheme(theme)).toBe(theme)
  })

  it('falls back to the default for unknown or missing values', () => {
    expect(parseTheme(null)).toBe(DEFAULT_THEME)
    expect(parseTheme('neon')).toBe(DEFAULT_THEME)
    expect(parseTheme(undefined)).toBe('black')
  })
})

describe('wallpaperStyle', () => {
  it('builds a background-image value for an image URL', () => {
    expect(wallpaperStyle('data:image/jpeg;base64,AAA').backgroundImage).toBe('url("data:image/jpeg;base64,AAA")')
  })

  it('escapes characters that could break out of the url() value', () => {
    const style = wallpaperStyle('https://x.test/a"b)c').backgroundImage
    expect(style).not.toContain('")c')
    expect(style).toContain('%22')
  })
})
