import type { Member, Review } from '../domain/types'
import { StarRating } from './StarRating'

interface ReviewListProps {
  reviews: Review[]
  members: Member[]
  emptyText?: string
}

/** Reviews newest first, each with the author's name, stars and text. */
export function ReviewList({ reviews, members, emptyText = 'Nenhuma avaliação ainda.' }: ReviewListProps) {
  if (reviews.length === 0) return <p className="empty">{emptyText}</p>

  const nameOf = (memberId: string) => members.find((member) => member.id === memberId)?.name ?? 'Desconhecido'
  const sorted = [...reviews].sort((a, b) => b.createdAt.localeCompare(a.createdAt))

  return (
    <ul className="review-list">
      {sorted.map((review) => (
        <li key={review.id} className="review-list__item">
          <header>
            <strong>{nameOf(review.memberId)}</strong>
            <StarRating value={review.rating} label={`Nota de ${nameOf(review.memberId)}`} />
          </header>
          {review.text && <p>{review.text}</p>}
          <time className="muted" dateTime={review.createdAt}>
            {new Date(review.createdAt).toLocaleDateString('pt-BR')}
          </time>
        </li>
      ))}
    </ul>
  )
}
