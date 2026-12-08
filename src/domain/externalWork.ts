import type { ExternalSource, Work, WorkKind } from './types'

/** A search result from an external catalog, before it is imported into the group's catalog. */
export interface ExternalWorkResult {
  source: ExternalSource
  externalId: string
  kind: WorkKind
  title: string
  /** Null when the external catalog does not know the release year. */
  year: number | null
  genres: string[]
  synopsis: string
  coverUrl: string
}

/** Stable key identifying a work in an external catalog. */
export function externalKey(source: ExternalSource, externalId: string): string {
  return `${source}:${externalId}`
}

/** True when the catalog already has this external work (same source and id). */
export function isAlreadyImported(works: Work[], result: Pick<ExternalWorkResult, 'source' | 'externalId'>): boolean {
  const key = externalKey(result.source, result.externalId)
  return works.some(
    (work) =>
      work.source !== undefined && work.externalId !== undefined && externalKey(work.source, work.externalId) === key,
  )
}

/** Turns a search result into the data stored in the catalog. The author is set by the caller. */
export function toWorkDraft(result: ExternalWorkResult): Omit<Work, 'id' | 'createdBy'> {
  return {
    kind: result.kind,
    title: result.title,
    year: result.year,
    genres: result.genres,
    synopsis: result.synopsis,
    coverUrl: result.coverUrl,
    source: result.source,
    externalId: result.externalId,
  }
}
