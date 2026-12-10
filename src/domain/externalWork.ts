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
  /** Games only, and only in a title's details. */
  platforms?: string[]
}

/** Stable key identifying a work in an external catalog. */
export function externalKey(source: ExternalSource, kind: WorkKind, externalId: string): string {
  return `${source}:${kind}:${externalId}`
}

type ExternalRef = Pick<ExternalWorkResult, 'source' | 'kind' | 'externalId'>

/** The catalog entry for this external work (same source, kind and id). */
export function findExternal(works: Work[], ref: ExternalRef): Work | undefined {
  const key = externalKey(ref.source, ref.kind, ref.externalId)
  return works.find(
    (work) =>
      work.source !== undefined &&
      work.externalId !== undefined &&
      externalKey(work.source, work.kind, work.externalId) === key,
  )
}

export function isAlreadyImported(works: Work[], ref: ExternalRef): boolean {
  return findExternal(works, ref) !== undefined
}
