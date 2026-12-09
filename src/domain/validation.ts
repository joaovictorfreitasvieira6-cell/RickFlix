export const REVIEW_TEXT_MAX_LENGTH = 800

/** Returns an error message for an invalid review, or null when it can be saved. */
export function validateReview(rating: number, text: string): string | null {
  if (rating < 1 || rating > 5) return 'Escolha uma nota de 1 a 5 estrelas.'
  if (text.length > REVIEW_TEXT_MAX_LENGTH) return `A resenha pode ter no máximo ${REVIEW_TEXT_MAX_LENGTH} caracteres.`
  return null
}
