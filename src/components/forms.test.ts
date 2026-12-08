import { describe, expect, it } from 'vitest'
import { REVIEW_TEXT_MAX_LENGTH, validateReview } from '../domain/validation'

describe('validateReview', () => {
  it('requires a rating from 1 to 5', () => {
    expect(validateReview(0, '')).not.toBeNull()
    expect(validateReview(6, '')).not.toBeNull()
    expect(validateReview(3, '')).toBeNull()
  })

  it('limits the length of the review', () => {
    expect(validateReview(4, 'x'.repeat(REVIEW_TEXT_MAX_LENGTH + 1))).toMatch(/máximo/)
    expect(validateReview(4, 'x'.repeat(REVIEW_TEXT_MAX_LENGTH))).toBeNull()
  })
})
