import type { CatalogSnapshot, Member, Review, WatchEntry, Work, WorkKind } from '../domain/types'
import { isSafeImageUrl } from '../domain/cover'

/**
 * Checks data read back from browser storage. Anything that does not match the expected shape is dropped,
 * so tampered or outdated data cannot break the UI. A broken image address is removed (the placeholder shows).
 */
type Dict = Record<string, unknown>

const isRecord = (value: unknown): value is Dict => typeof value === 'object' && value !== null && !Array.isArray(value)
const isText = (value: unknown): value is string => typeof value === 'string'
const isStringList = (value: unknown): value is string[] => Array.isArray(value) && value.every(isText)
const isKind = (value: unknown): value is WorkKind => value === 'movie' || value === 'series' || value === 'game'
const isDate = (value: unknown): value is string => isText(value) && !Number.isNaN(Date.parse(value))
const isRating = (value: unknown): value is number =>
  Number.isInteger(value) && (value as number) >= 1 && (value as number) <= 5

function toMember(value: unknown, allowLocalHttp: boolean): Member | null {
  if (!isRecord(value) || !isText(value.id) || !isText(value.name) || !isText(value.handle)) return null
  const member: Member = { id: value.id, name: value.name, handle: value.handle }
  // Profile fields are optional. An unsafe picture is dropped, not the whole member.
  if (isText(value.avatarUrl) && value.avatarUrl !== '' && isSafeImageUrl(value.avatarUrl, allowLocalHttp))
    member.avatarUrl = value.avatarUrl
  if (isText(value.bannerUrl) && value.bannerUrl !== '' && isSafeImageUrl(value.bannerUrl, allowLocalHttp))
    member.bannerUrl = value.bannerUrl
  if (isStringList(value.topMovieIds)) member.topMovieIds = value.topMovieIds
  if (isStringList(value.topGameIds)) member.topGameIds = value.topGameIds
  return member
}

function toWork(value: unknown, allowLocalHttp: boolean): Work | null {
  if (!isRecord(value)) return null
  const { id, kind, title, year, genres, synopsis, coverUrl, createdBy } = value
  if (!isText(id) || !isKind(kind) || !isText(title) || !title.trim() || !(year === null || Number.isInteger(year)))
    return null
  if (!isStringList(genres) || !isText(synopsis) || !isText(createdBy)) return null
  // A cover that is not safe (or too large) is cleared, so the work stays and shows the placeholder.
  const safeCover = isText(coverUrl) && coverUrl !== '' && isSafeImageUrl(coverUrl, allowLocalHttp) ? coverUrl : ''
  const work: Work = { id, kind, title, year: year as number | null, genres, synopsis, coverUrl: safeCover, createdBy }
  // Import origin: kept so an imported work is recognised and not imported twice.
  if (value.source === 'tmdb' || value.source === 'rawg') work.source = value.source
  if (isText(value.externalId)) work.externalId = value.externalId
  return work
}

function toReview(value: unknown): Review | null {
  if (!isRecord(value)) return null
  const { id, workId, memberId, rating, text, createdAt } = value
  if (!isText(id) || !isText(workId) || !isText(memberId) || !isRating(rating)) return null
  if (!isText(text) || !isDate(createdAt)) return null
  return { id, workId, memberId, rating, text, createdAt }
}

function toWatchEntry(value: unknown): WatchEntry | null {
  if (!isRecord(value)) return null
  const { id, memberId, workId, status, addedAt } = value
  if (!isText(id) || !isText(memberId) || !isText(workId) || !isDate(addedAt)) return null
  if (status !== 'want' && status !== 'done') return null
  return { id, memberId, workId, status, addedAt }
}

/**
 * Returns a checked snapshot, or null when the top level is not usable (the caller then falls back to the seed).
 * Items that fail their checks are dropped, and so are reviews and list entries that point to missing members or works.
 */
export function sanitizeSnapshot(value: unknown, allowLocalHttp = false): CatalogSnapshot | null {
  if (!isRecord(value)) return null
  const { members, works, reviews, watchlist } = value
  if (!Array.isArray(members) || !Array.isArray(works) || !Array.isArray(reviews) || !Array.isArray(watchlist))
    return null

  const checkedMembers = members
    .map((item) => toMember(item, allowLocalHttp))
    .filter((item): item is Member => item !== null)
  if (checkedMembers.length === 0) return null
  const checkedWorks = works.map((item) => toWork(item, allowLocalHttp)).filter((item): item is Work => item !== null)

  const memberIds = new Set(checkedMembers.map((member) => member.id))
  const workIds = new Set(checkedWorks.map((work) => work.id))
  const seenReviews = new Set<string>()
  const checkedReviews = reviews.map(toReview).filter((item): item is Review => {
    if (!item || !memberIds.has(item.memberId) || !workIds.has(item.workId)) return false
    const key = `${item.workId}|${item.memberId}`
    if (seenReviews.has(key)) return false
    seenReviews.add(key)
    return true
  })
  const checkedWatchlist = watchlist
    .map(toWatchEntry)
    .filter((item): item is WatchEntry => item !== null && memberIds.has(item.memberId) && workIds.has(item.workId))

  return { members: checkedMembers, works: checkedWorks, reviews: checkedReviews, watchlist: checkedWatchlist }
}
