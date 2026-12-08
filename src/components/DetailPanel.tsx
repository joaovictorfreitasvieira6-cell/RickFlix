import { KIND_LABELS } from '../domain/kinds'
import { Link } from 'react-router-dom'
import type { Review, Work } from '../domain/types'
import { averageRating, reviewsForWork } from '../domain/stats'
import { WorkCover } from './WorkCover'
import { StarRating } from './StarRating'
import { Sparkline } from './Charts'

interface DetailPanelProps {
  work: Work
  reviews: Review[]
  currentMemberId: string
}

/** Lower panel with cover, title, genre tags, synopsis, metrics and a small rating chart. */
export function DetailPanel({ work, reviews, currentMemberId }: DetailPanelProps) {
  const workReviews = reviewsForWork(reviews, work.id)
  const average = averageRating(workReviews)
  const mine = workReviews.find((review) => review.memberId === currentMemberId)
  const ratingsOverTime = [...workReviews]
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    .map((review) => review.rating)

  return (
    <section className="detail-panel" aria-labelledby="detail-title">
      <WorkCover work={work} className="detail-panel__cover" />
      <div className="detail-panel__body">
        <h2 id="detail-title">
          {work.title} <span className="muted">({work.year ?? 'Ano desconhecido'})</span>
        </h2>
        <ul className="tags" aria-label="Gêneros">
          <li className="tag tag--kind">{KIND_LABELS[work.kind]}</li>
          {work.genres.map((genre) => (
            <li key={genre} className="tag">
              {genre}
            </li>
          ))}
        </ul>
        <p className="detail-panel__synopsis">{work.synopsis}</p>
        <div className="detail-panel__metrics">
          <div>
            <span className="muted">Média do grupo</span>
            <StarRating value={average} label="Média do grupo" />
            <span className="muted">{workReviews.length} avaliação(ões)</span>
          </div>
          <div>
            <span className="muted">Sua nota</span>
            {mine ? <StarRating value={mine.rating} label="Sua nota" /> : <span>Ainda não avaliada</span>}
          </div>
          <div className="detail-panel__chart">
            <span className="muted">Notas ao longo do tempo</span>
            <Sparkline values={ratingsOverTime} label={`Evolução das notas de ${work.title}`} />
          </div>
        </div>
        <Link to={`/works/${work.id}`} className="button">
          Ver página da obra
        </Link>
      </div>
    </section>
  )
}
