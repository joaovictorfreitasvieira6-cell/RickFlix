import type { Work, WorkKind } from './types'
import { coverProblem } from './cover'

export const REVIEW_TEXT_MAX_LENGTH = 800
export const MIN_WORK_YEAR = 1888

/** Returns an error message for an invalid review, or null when it can be saved. */
export function validateReview(rating: number, text: string): string | null {
  if (rating < 1 || rating > 5) return 'Escolha uma nota de 1 a 5 estrelas.'
  if (text.length > REVIEW_TEXT_MAX_LENGTH) return `A resenha pode ter no máximo ${REVIEW_TEXT_MAX_LENGTH} caracteres.`
  return null
}

/** A catalog entry before the app assigns its id and author. */
export type WorkDraft = Omit<Work, 'id' | 'createdBy'>

/**
 * Returns an error message for an invalid catalog entry, or null when it is valid.
 * allowLocalHttp follows the build mode (see config.ts).
 */
export function validateWorkDraft(draft: WorkDraft, currentYear: number, allowLocalHttp = false): string | null {
  if (!draft.title.trim()) return 'Informe o título.'
  if (
    draft.year === null ||
    !Number.isInteger(draft.year) ||
    draft.year < MIN_WORK_YEAR ||
    draft.year > currentYear + 1
  ) {
    return `Informe um ano entre ${MIN_WORK_YEAR} e ${currentYear + 1}.`
  }
  if (draft.genres.length === 0) return 'Informe pelo menos um gênero.'
  if (draft.coverUrl) {
    const problem = coverProblem(draft.coverUrl, allowLocalHttp)
    if (problem) return problem
  }
  return null
}

/** Splits a comma-separated list, trimming and dropping empty entries. */
export function parseGenres(text: string): string[] {
  return text
    .split(',')
    .map((genre) => genre.trim())
    .filter(Boolean)
}

export const WORK_KINDS: WorkKind[] = ['movie', 'game']
