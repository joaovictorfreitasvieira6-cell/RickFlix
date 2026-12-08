import type { Review, Work } from '../domain/types'

export const WORKS: Work[] = [
  {
    id: 'a',
    kind: 'movie',
    title: 'Alfa',
    year: 2020,
    genres: ['Drama', 'Ficção científica'],
    synopsis: '',
    coverUrl: '',
    createdBy: 'ana',
  },
  {
    id: 'b',
    kind: 'game',
    title: 'Beta',
    year: 2018,
    genres: ['Ação'],
    synopsis: '',
    coverUrl: '',
    createdBy: 'bruno',
  },
  {
    id: 'c',
    kind: 'movie',
    title: 'Gama',
    year: 2020,
    genres: ['Comédia'],
    synopsis: '',
    coverUrl: '',
    createdBy: 'carla',
  },
  {
    id: 'd',
    kind: 'movie',
    title: 'Delta',
    year: 2010,
    genres: ['Drama'],
    synopsis: '',
    coverUrl: '',
    createdBy: 'ana',
  },
]

export function review(
  id: string,
  workId: string,
  memberId: string,
  rating: number,
  createdAt = '2026-01-01T00:00:00.000Z',
): Review {
  return { id, workId, memberId, rating, text: '', createdAt }
}

export const REVIEWS: Review[] = [
  review('1', 'a', 'me', 5, '2026-01-01T00:00:00.000Z'),
  review('2', 'a', 'ana', 4, '2026-01-02T00:00:00.000Z'),
  review('3', 'b', 'me', 2, '2026-01-03T00:00:00.000Z'),
  review('4', 'c', 'bruno', 5, '2026-01-04T00:00:00.000Z'),
  review('5', 'c', 'me', 5, '2026-01-05T00:00:00.000Z'),
]
