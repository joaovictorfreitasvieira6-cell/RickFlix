import { describe, expect, it } from 'vitest'
import { MOTIF_COUNT, hashString, monogramFor, motifFor, rays } from './engravingMotif'

describe('engraving motif', () => {
  it('gives the same motif for the same work every time', () => {
    expect(motifFor('outer-wilds')).toBe(motifFor('outer-wilds'))
  })

  it('always picks one of the available motifs', () => {
    for (const id of ['a', 'interstellar', 'rdr2', 'work-123', 'x'.repeat(40)]) {
      const motif = motifFor(id)
      expect(motif).toBeGreaterThanOrEqual(0)
      expect(motif).toBeLessThan(MOTIF_COUNT)
    }
  })

  it('hashes different ids differently in general', () => {
    expect(hashString('interstellar')).not.toBe(hashString('hades'))
  })

  it('builds the monogram from up to two words', () => {
    expect(monogramFor('Red Dead Redemption 2')).toBe('RD')
    expect(monogramFor('  interestelar  ')).toBe('I')
    expect(monogramFor('')).toBe('')
  })

  it('draws the requested number of rays with valid paths', () => {
    const paths = rays(100, 112, 16, 74)
    expect(paths).toHaveLength(16)
    expect(paths[0]).toMatch(/^M100 112L/)
  })
})
