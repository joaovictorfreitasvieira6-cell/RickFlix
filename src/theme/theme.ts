/** The three colour modes of the app: black, gold (default) and light. */
export const THEMES = ['black', 'gold', 'light'] as const

export type Theme = (typeof THEMES)[number]

export const DEFAULT_THEME: Theme = 'black'

export const THEME_STORAGE_KEY = 'rickflix.theme'

export const THEME_LABELS: Record<Theme, string> = {
  black: 'Preto',
  gold: 'Dourado',
  light: 'Claro',
}

/** Turns a saved value into a valid theme, falling back to the default for anything unknown. */
export function parseTheme(value: string | null | undefined): Theme {
  return (THEMES as readonly string[]).includes(value ?? '') ? (value as Theme) : DEFAULT_THEME
}

/** Characters that could end the url() value early, and the newlines that would break the style. */
const UNSAFE_URL_CHARS = /["\\)\n\r]/g

/** Inline style that paints an image as a page wallpaper. Unsafe characters are percent-encoded. */
export function wallpaperStyle(imageUrl: string): { backgroundImage: string } {
  const safe = imageUrl.replace(UNSAFE_URL_CHARS, (char) => encodeURIComponent(char))
  return { backgroundImage: `url("${safe}")` }
}
