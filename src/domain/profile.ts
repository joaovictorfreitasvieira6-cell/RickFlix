import type { Member, Review, Work, WorkKind } from './types'

/** How many works a member can pin in each top list. */
export const TOP_LIMIT = 5

export const MAX_NAME_LENGTH = 40

/** A work with the rating the member gave it. */
export interface RankedWork {
  work: Work
  rating: number
}

/** Keeps only known works of the right kind, without repeats, up to the top limit. Order is preserved. */
export function normalizeTopIds(ids: string[], works: Work[], kind: WorkKind): string[] {
  const allowed = new Set(works.filter((work) => work.kind === kind).map((work) => work.id))
  const seen = new Set<string>()
  const result: string[] = []
  for (const id of ids) {
    if (!allowed.has(id) || seen.has(id)) continue
    seen.add(id)
    result.push(id)
    if (result.length === TOP_LIMIT) break
  }
  return result
}

/** A member's own ratings for works of one kind, best first, ties sorted by title. */
export function bestRatedByMember(
  works: Work[],
  reviews: Review[],
  memberId: string,
  kind: WorkKind,
  limit: number,
): RankedWork[] {
  const worksById = new Map(works.map((work) => [work.id, work]))
  return reviews
    .filter((review) => review.memberId === memberId)
    .flatMap((review) => {
      const work = worksById.get(review.workId)
      return work && work.kind === kind ? [{ work, rating: review.rating }] : []
    })
    .sort((a, b) => b.rating - a.rating || a.work.title.localeCompare(b.work.title))
    .slice(0, limit)
}

/**
 * The works shown in a top list. The member's own picks come first, in their order. When there are
 * no picks, the list falls back to the member's best rated works of that kind.
 */
export function topWorksFor(member: Member, works: Work[], reviews: Review[], kind: WorkKind): Work[] {
  const picks = kind === 'movie' ? (member.topMovieIds ?? []) : (member.topGameIds ?? [])
  const byId = new Map(works.map((work) => [work.id, work]))
  const chosen = normalizeTopIds(picks, works, kind)
    .map((id) => byId.get(id))
    .filter((work): work is Work => Boolean(work))
  if (chosen.length > 0) return chosen
  return bestRatedByMember(works, reviews, member.id, kind, TOP_LIMIT).map((item) => item.work)
}

/** True when the list was filled by the member (not the automatic fallback). */
export function hasManualTop(member: Member, works: Work[], kind: WorkKind): boolean {
  const picks = kind === 'movie' ? (member.topMovieIds ?? []) : (member.topGameIds ?? [])
  return normalizeTopIds(picks, works, kind).length > 0
}

/** Accepts only image files (by MIME type), so a document cannot be saved as a picture. */
export function isImageFile(file: { type: string }): boolean {
  return /^image\/(png|jpeg|jpg|webp|gif)$/.test(file.type)
}

/** Returns an error for an invalid display name, or null when it is valid. */
export function validateDisplayName(name: string): string | null {
  const trimmed = name.trim()
  if (!trimmed) return 'Informe um nome.'
  if (trimmed.length > MAX_NAME_LENGTH) return `O nome pode ter no máximo ${MAX_NAME_LENGTH} caracteres.`
  return null
}
