import type { Review, Work, WorkKind } from '../domain/types'

export interface RankedWork {
  work: Work
  rating: number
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

/** A member's reviews, newest first, each paired with its work (reviews of unknown works are skipped). */
export function memberHistory(works: Work[], reviews: Review[], memberId: string): Array<{ review: Review; work: Work }> {
  const worksById = new Map(works.map((work) => [work.id, work]))
  return reviews
    .filter((review) => review.memberId === memberId)
    .flatMap((review) => {
      const work = worksById.get(review.workId)
      return work ? [{ review, work }] : []
    })
    .sort((a, b) => b.review.createdAt.localeCompare(a.review.createdAt))
}
