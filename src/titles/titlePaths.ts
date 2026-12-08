import type { ExternalWorkResult } from '../domain/externalWork'
import type { TitleKind, Work } from '../domain/types'

export interface TitleRef {
  kind: TitleKind
  externalId: string
}

/** The TMDB identity of a work, or null for games and entries typed by hand in the past. */
export function titleRef(work: Pick<Work, 'kind' | 'source' | 'externalId'>): TitleRef | null {
  if (work.source !== 'tmdb' || !work.externalId || work.kind === 'game') return null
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
