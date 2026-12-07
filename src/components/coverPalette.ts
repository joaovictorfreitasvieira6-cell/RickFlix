import { hashString } from './engravingMotif'

/** One palette per cover. Colours come from the app's identity: portal green, cyan and purple. */
export interface CoverPalette {
  ground: string
  glow: string
  line: string
  accent: string
}

const PALETTES: CoverPalette[] = [
  { ground: '#06100c', glow: '#1f8a5c', line: '#9dffd0', accent: '#5dffb0' },
  { ground: '#050c12', glow: '#1c7f9c', line: '#a6f0ff', accent: '#3fe0ff' },
  { ground: '#0a0712', glow: '#6a3fbf', line: '#d6c4ff', accent: '#9b6bff' },
  { ground: '#0a1009', glow: '#3f8f2f', line: '#c3f5b0', accent: '#8dff6b' },
  { ground: '#080c14', glow: '#2b4f9c', line: '#b8d0ff', accent: '#6fa8ff' },
]

/** Stable palette for a work: the same work always gets the same colours. */
export function paletteFor(workId: string): CoverPalette {
  return PALETTES[hashString(workId) % PALETTES.length]
}
