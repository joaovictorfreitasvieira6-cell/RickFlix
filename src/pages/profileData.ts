import type { Review, Work } from '../domain/types'

export { bestRatedByMember, type RankedWork } from '../domain/profile'

/** A member's reviews, newest first, each paired with its work (reviews of unknown works are skipped). */
export function memberHistory(
  works: Work[],
  reviews: Review[],
  memberId: string,
): Array<{ review: Review; work: Work }> {
  const worksById = new Map(works.map((work) => [work.id, work]))
  return reviews
    .filter((review) => review.memberId === memberId)
    .flatMap((review) => {
      const work = worksById.get(review.workId)
      return work ? [{ review, work }] : []
    })
    .sort((a, b) => b.review.createdAt.localeCompare(a.review.createdAt))
}
