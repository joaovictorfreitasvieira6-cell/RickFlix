import { useEffect, useState } from 'react'
import { DEFAULT_THEME, THEME_STORAGE_KEY, parseTheme, type Theme } from './theme'

/** Current colour mode. Applied to the document root and remembered in the browser. */
export function useTheme(): [Theme, (theme: Theme) => void] {
  const [theme, setTheme] = useState<Theme>(() => {
    try {
      return parseTheme(window.localStorage.getItem(THEME_STORAGE_KEY))
    } catch {
      return DEFAULT_THEME
    }
  })

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme)
    } catch {
      // Storage may be unavailable; the theme still applies for this visit.
    }
  }, [theme])

  return [theme, setTheme]
}
