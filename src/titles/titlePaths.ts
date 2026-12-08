import type { ExternalWorkResult } from '../domain/externalWork'
import type { WorkKind, Work } from '../domain/types'

export interface TitleRef {
  kind: WorkKind
  externalId: string
}

/** Games come from RAWG, films and series from TMDB. */
export const sourceOf = (kind: WorkKind) => (kind === 'game' ? 'rawg' : 'tmdb')

/** The TMDB or RAWG identity of a work, or null for entries typed by hand in the past. */
export function titleRef(work: Pick<Work, 'kind' | 'source' | 'externalId'>): TitleRef | null {
  if (!work.externalId || work.source !== sourceOf(work.kind)) return null
  return { kind: work.kind, externalId: work.externalId }
}

export const titleUrl = ({ kind, externalId }: { kind: string; externalId: string }) =>
  `/titles/${kind}/${encodeURIComponent(externalId)}`

/** A TMDB result in the shape the cover components draw. */
export const asWork = (result: ExternalWorkResult): Work => ({
  ...result,
  id: `${result.kind}-${result.externalId}`,
  createdBy: '',
})
