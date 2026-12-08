import { describe, expect, it } from 'vitest'
import {
  REVIEW_TEXT_MAX_LENGTH,
  parseGenres,
  validateReview,
  validateWorkDraft,
  type WorkDraft,
} from '../domain/validation'

const validDraft: WorkDraft = {
  kind: 'movie',
  title: 'Filme',
  year: 2020,
  genres: ['Drama'],
  synopsis: '',
  coverUrl: '',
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

  it('only accepts https cover URLs in production mode', () => {
    expect(validateWorkDraft({ ...validDraft, coverUrl: 'javascript:alert(1)' }, currentYear, false)).toMatch(/https/)
    expect(validateWorkDraft({ ...validDraft, coverUrl: 'http://localhost:5173/a.png' }, currentYear, false)).toMatch(
      /https/,
    )
    expect(
      validateWorkDraft({ ...validDraft, coverUrl: 'https://exemplo.com/capa.jpg' }, currentYear, false),
    ).toBeNull()
  })

  it('accepts localhost http only in development mode', () => {
    expect(validateWorkDraft({ ...validDraft, coverUrl: 'http://localhost:5173/a.png' }, currentYear, true)).toBeNull()
    expect(validateWorkDraft({ ...validDraft, coverUrl: 'http://exemplo.com/a.png' }, currentYear, true)).toMatch(
      /https/,
    )
  })

  it('reports an over-long cover link in Portuguese', () => {
    const long = 'https://exemplo.com/' + 'a'.repeat(2100)
    expect(validateWorkDraft({ ...validDraft, coverUrl: long }, currentYear)).toMatch(/longo demais/)
  })

  it('accepts uploaded images and refuses non-image data', () => {
    expect(
      validateWorkDraft({ ...validDraft, coverUrl: 'data:image/jpeg;base64,/9j/AAA' }, currentYear, false),
    ).toBeNull()
    expect(
      validateWorkDraft({ ...validDraft, coverUrl: 'data:text/html;base64,PGgxPg==' }, currentYear, false),
    ).toMatch(/imagem/)
  })
})

describe('parseGenres', () => {
  it('splits, trims and drops empty entries', () => {
    expect(parseGenres(' Drama , , Ação,')).toEqual(['Drama', 'Ação'])
  })
})
