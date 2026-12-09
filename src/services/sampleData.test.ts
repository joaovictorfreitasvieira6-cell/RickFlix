import { describe, expect, it } from 'vitest'
import { SEED_DATA } from '../data/seed'
import { withoutSampleData } from './sampleData'

describe('withoutSampleData', () => {
  it('removes the untouched sample catalog, keeping only the person', () => {
    const cleaned = withoutSampleData(structuredClone(SEED_DATA))
    expect(cleaned.members.map((member) => member.id)).toEqual(['me'])
    expect([cleaned.works, cleaned.reviews, cleaned.watchlist]).toEqual([[], [], []])
  })

  it('keeps what the person changed and the sample work it points to', () => {
    const stored = structuredClone(SEED_DATA)
    stored.reviews[0] = { ...stored.reviews[0], rating: 2, text: 'Mudei de ideia' }
    const cleaned = withoutSampleData(stored)
    expect(cleaned.reviews.map((review) => review.text)).toEqual(['Mudei de ideia'])
    expect(cleaned.works.map((work) => work.id)).toEqual(['interstellar'])
  })
})
