import type { Work } from './types'

/** Normalises text for comparison: lower case, no accents, single spaces. */
export function normaliseText(value: string): string {
  return value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim()
}

/** Works whose title, genres or synopsis contain every word of the query. An empty query keeps everything. */
export function searchWorks(works: Work[], query: string): Work[] {
  const words = normaliseText(query).split(' ').filter(Boolean)
  if (words.length === 0) return works
  return works.filter((work) => {
    const haystack = normaliseText([work.title, ...work.genres, work.synopsis].join(' '))
    return words.every((word) => haystack.includes(word))
  })
}
