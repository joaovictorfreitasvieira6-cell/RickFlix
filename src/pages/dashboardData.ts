import type { Review, Work } from '../domain/types'

export const RECENT_WORKS_LIMIT = 7

/** Works ordered by their most recent review (newest first), falling back to catalog order. */
export function recentWorks(works: Work[], reviews: Review[], limit: number): Work[] {
  const latestByWork = new Map<string, string>()
  reviews.forEach((review) => {
    const current = latestByWork.get(review.workId)
    if (!current || review.createdAt > current) latestByWork.set(review.workId, review.createdAt)
  })
  return [...works]
    .sort((a, b) => (latestByWork.get(b.id) ?? '').localeCompare(latestByWork.get(a.id) ?? ''))
    .slice(0, limit)
}

/** The newest reviews written by members other than the current one. */
export function latestFriendReviews(reviews: Review[], currentMemberId: string, limit: number): Review[] {
  return reviews
    .filter((review) => review.memberId !== currentMemberId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, limit)
}
