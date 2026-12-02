import { describe, expect, it } from 'vitest'
import { REVIEW_TEXT_MAX_LENGTH, parseGenres, validateReview, validateWorkDraft, type WorkDraft } from '../domain/validation'

const validDraft: WorkDraft = {
  kind: 'movie', title: 'Filme', year: 2020, genres: ['Drama'], synopsis: '', coverUrl: '',
}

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

describe('validateWorkDraft', () => {
  const currentYear = 2026

  it('accepts a valid draft', () => {
    expect(validateWorkDraft(validDraft, currentYear)).toBeNull()
  })

  it('requires a title', () => {
    expect(validateWorkDraft({ ...validDraft, title: '   ' }, currentYear)).toMatch(/título/)
  })

  it('checks the year range', () => {
    expect(validateWorkDraft({ ...validDraft, year: 1700 }, currentYear)).toMatch(/ano/)
    expect(validateWorkDraft({ ...validDraft, year: 2100 }, currentYear)).toMatch(/ano/)
    expect(validateWorkDraft({ ...validDraft, year: 2027 }, currentYear)).toBeNull()
  })

  it('requires at least one genre', () => {
    expect(validateWorkDraft({ ...validDraft, genres: [] }, currentYear)).toMatch(/gênero/)
  })

  it('only accepts http and https cover URLs', () => {
    expect(validateWorkDraft({ ...validDraft, coverUrl: 'javascript:alert(1)' }, currentYear)).toMatch(/URL/)
    expect(validateWorkDraft({ ...validDraft, coverUrl: 'https://exemplo.com/capa.jpg' }, currentYear)).toBeNull()
  })
})

describe('parseGenres', () => {
  it('splits, trims and drops empty entries', () => {
    expect(parseGenres(' Drama , , Ação,')).toEqual(['Drama', 'Ação'])
  })
})
