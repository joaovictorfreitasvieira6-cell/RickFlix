/** Stable number from a string, so each work always gets the same engraving motif. */
export function hashString(value: string): number {
  let hash = 0
  for (const char of value) {
    hash = (hash * 31 + char.charCodeAt(0)) >>> 0
  }
  return hash
}

export const MOTIF_COUNT = 3

/** Which of the three motifs a work uses. Stable for the same id. */
export function motifFor(workId: string): number {
  return hashString(workId) % MOTIF_COUNT
}

/** Initials of the title (up to two words), used as the engraved monogram. */
export function monogramFor(title: string): string {
  return title
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join('')
}

/** Paths of the rays of the compass motif, from the centre outwards. */
export function rays(cx: number, cy: number, count: number, length: number): string[] {
  return Array.from({ length: count }, (_, index) => {
    const angle = (index / count) * Math.PI * 2
    const x = cx + Math.cos(angle) * length
    const y = cy + Math.sin(angle) * length
    return `M${cx} ${cy}L${x.toFixed(1)} ${y.toFixed(1)}`
  })
}
