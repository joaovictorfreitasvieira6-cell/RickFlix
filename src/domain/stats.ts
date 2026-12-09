import type { Review, Work, WorkKind } from './types'

/** Rounds to one decimal place. Returns 0 for an empty list. */
export function roundRating(value: number): number {
  return Math.round(value * 10) / 10
}

/** Average rating of a list of reviews, or 0 when there are none. */
export function averageRating(reviews: Review[]): number {
  if (reviews.length === 0) return 0
  const total = reviews.reduce((sum, review) => sum + review.rating, 0)
  return roundRating(total / reviews.length)
}

/** Reviews that belong to one work. */
export function reviewsForWork(reviews: Review[], workId: string): Review[] {
  return reviews.filter((review) => review.workId === workId)
}

/** Reviews written by one member. */
export function reviewsByMember(reviews: Review[], memberId: string): Review[] {
  return reviews.filter((review) => review.memberId === memberId)
}

/** Average rating of one work across the group. */
export function averageForWork(reviews: Review[], workId: string): number {
  return averageRating(reviewsForWork(reviews, workId))
}

/** Works of one kind, sorted by average rating (highest first), then by title. Works without reviews are left out. */
export function topRatedWorks(works: Work[], reviews: Review[], kind: WorkKind, limit: number): Work[] {
  return works
    .filter((work) => work.kind === kind && reviewsForWork(reviews, work.id).length > 0)
    .sort((a, b) => averageForWork(reviews, b.id) - averageForWork(reviews, a.id) || a.title.localeCompare(b.title))
    .slice(0, limit)
}

/** Counts of ratings per star value (1 to 5). */
export function ratingDistribution(reviews: Review[]): number[] {
  const counts = [0, 0, 0, 0, 0]
  reviews.forEach((review) => {
    const index = Math.min(5, Math.max(1, Math.round(review.rating))) - 1
    counts[index] += 1
  })
  return counts
}

/** Personal statistics for one member: how many reviews, their average, and the favourite genre. */
export interface MemberStats {
  reviewCount: number
  averageGiven: number
  favouriteGenre: string | null
  kindCounts: Record<WorkKind, number>
}

/** Summarises a member's reviews against the works they rate. */
export function memberStats(memberReviews: Review[], works: Work[]): MemberStats {
  const worksById = new Map(works.map((work) => [work.id, work]))
  const genreCount = new Map<string, number>()
  const kindCounts: Record<WorkKind, number> = { movie: 0, series: 0, game: 0 }

  memberReviews.forEach((review) => {
    const work = worksById.get(review.workId)
    if (!work) return
    kindCounts[work.kind] += 1
    work.genres.forEach((genre) => genreCount.set(genre, (genreCount.get(genre) ?? 0) + 1))
  })

  const favouriteGenre =
    [...genreCount.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0] ?? null

  return {
    reviewCount: memberReviews.length,
    averageGiven: averageRating(memberReviews),
    favouriteGenre,
    kindCounts,
  }
}
