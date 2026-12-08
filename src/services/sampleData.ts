import { SEED_DATA } from '../data/seed'
import type { CatalogSnapshot } from '../domain/types'

/** What a new browser starts with: only the signed-in person, shown by name through memberIdentity. */
export const EMPTY_CATALOG: CatalogSnapshot = {
  members: [{ id: 'me', name: 'Você', handle: 'voce' }],
  works: [],
  reviews: [],
  watchlist: [],
}

/**
 * Earlier versions saved the sample catalog in the browser. This takes it out, and keeps whatever the person
 * changed: a sample review or list entry that was edited stays, and so does the sample work it points to.
 */
export function withoutSampleData(snapshot: CatalogSnapshot): CatalogSnapshot {
  const sampleReviews = new Set(SEED_DATA.reviews.map((r) => `${r.id}|${r.rating}|${r.text}`))
  const sampleEntries = new Set(SEED_DATA.watchlist.map((e) => `${e.id}|${e.status}`))
  const reviews = snapshot.reviews.filter((r) => !sampleReviews.has(`${r.id}|${r.rating}|${r.text}`))
  const watchlist = snapshot.watchlist.filter((e) => !sampleEntries.has(`${e.id}|${e.status}`))

  const usedWorks = new Set([...reviews, ...watchlist].map((item) => item.workId))
  const sampleWorks = new Set(SEED_DATA.works.map((work) => work.id))
  const works = snapshot.works.filter((work) => !sampleWorks.has(work.id) || usedWorks.has(work.id))

  const authors = new Set([...reviews, ...watchlist].map((item) => item.memberId))
  const sampleFriends = new Set(SEED_DATA.members.map((m) => m.id).filter((id) => id !== 'me'))
  const members = snapshot.members.filter((m) => !sampleFriends.has(m.id) || authors.has(m.id))

  return { members, works, reviews, watchlist }
}
