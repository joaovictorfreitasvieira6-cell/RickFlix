import { describe, expect, it } from 'vitest'
import { isAlreadyImported, toWorkDraft, type ExternalWorkResult } from './externalWork'
import type { Work } from './types'

const result: ExternalWorkResult = {
  source: 'tmdb',
  externalId: '603',
  kind: 'movie',
  title: 'Matrix',
  year: 1999,
  genres: ['Ação'],
  synopsis: 'x',
  coverUrl: 'https://image.example/matrix.jpg',
}

const existing: Work = {
  id: 'work-1',
  kind: 'movie',
  title: 'Matrix',
  year: 1999,
  genres: [],
  synopsis: '',
  coverUrl: '',
  createdBy: 'ana',
  source: 'tmdb',
  externalId: '603',
}

describe('isAlreadyImported', () => {
  it('matches on source and external id together', () => {
    expect(isAlreadyImported([existing], result)).toBe(true)
    expect(isAlreadyImported([existing], { ...result, source: 'rawg' })).toBe(false)
    expect(isAlreadyImported([existing], { ...result, externalId: '999' })).toBe(false)
  })

  it('ignores works that were added by hand', () => {
    const manual: Work = { ...existing, source: undefined, externalId: undefined }
    expect(isAlreadyImported([manual], result)).toBe(false)
  })
})

describe('toWorkDraft', () => {
  it('keeps the source and id so the work can be recognised later', () => {
    const draft = toWorkDraft(result)
    expect(draft).toMatchObject({ source: 'tmdb', externalId: '603', title: 'Matrix', kind: 'movie' })
    expect(draft).not.toHaveProperty('id')
  })
})
