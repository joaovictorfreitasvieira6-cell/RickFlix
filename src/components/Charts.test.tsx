import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { RatingDistribution } from './Charts'
import { ratingDistribution } from '../domain/stats'
import type { Review } from '../domain/types'

const review = (id: string, rating: number): Review => ({
  id,
  workId: 'w',
  memberId: id,
  rating,
  text: '',
  createdAt: '2026-01-01T00:00:00.000Z',
})

describe('RatingDistribution', () => {
  it('shows each count next to its own star value, 5 stars first', () => {
    render(<RatingDistribution counts={ratingDistribution([review('a', 5), review('b', 5), review('c', 2)])} />)
    expect(screen.getAllByRole('listitem').map((row) => row.textContent)).toEqual(['5★2', '4★0', '3★0', '2★1', '1★0'])
  })
})
