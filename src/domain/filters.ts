import { averageForWork } from './stats'
import type { Review, Work, WorkKind } from './types'

export type SortOrder = 'rating-desc' | 'rating-asc' | 'year-desc' | 'title-asc'

export interface CatalogFilter {
  kind: WorkKind | 'all'
  genre: string | 'all'
  year: number | 'all'
  sort: SortOrder
}

export const DEFAULT_FILTER: CatalogFilter = { kind: 'all', genre: 'all', year: 'all', sort: 'rating-desc' }

/** Genres present in the catalog, alphabetically. */
export function listGenres(works: Work[]): string[] {
  return [...new Set(works.flatMap((work) => work.genres))].sort((a, b) => a.localeCompare(b))
}

/** Release years present in the catalog, newest first. */
export function listYears(works: Work[]): number[] {
  return [...new Set(works.flatMap((work) => work.year ?? []))].sort((a, b) => b - a)
}

/** Keeps the works that match every active filter. */
export function applyFilter(works: Work[], filter: CatalogFilter): Work[] {
  return works.filter(
    (work) =>
      (filter.kind === 'all' || work.kind === filter.kind) &&
      (filter.genre === 'all' || work.genres.includes(filter.genre)) &&
      (filter.year === 'all' || work.year === filter.year),
  )
}

/** Sorts works by the chosen order. Ties fall back to the title. */
export function sortWorks(works: Work[], reviews: Review[], order: SortOrder): Work[] {
  const byTitle = (a: Work, b: Work) => a.title.localeCompare(b.title)
  const copy = [...works]
  switch (order) {
    case 'rating-desc':
      return copy.sort((a, b) => averageForWork(reviews, b.id) - averageForWork(reviews, a.id) || byTitle(a, b))
    case 'rating-asc':
      return copy.sort((a, b) => averageForWork(reviews, a.id) - averageForWork(reviews, b.id) || byTitle(a, b))
    case 'year-desc':
      return copy.sort((a, b) => (b.year ?? 0) - (a.year ?? 0) || byTitle(a, b))
    case 'title-asc':
      return copy.sort(byTitle)
  }
}

/** Filter then sort, in one call used by the Explore page. */
export function queryCatalog(works: Work[], reviews: Review[], filter: CatalogFilter): Work[] {
  return sortWorks(applyFilter(works, filter), reviews, filter.sort)
}
