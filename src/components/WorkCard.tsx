import { KIND_LABELS } from '../domain/kinds'
import { Link } from 'react-router-dom'
import type { Work } from '../domain/types'
import { WorkCover } from './WorkCover'
import { StarRating } from './StarRating'

interface WorkCardProps {
  work: Work
  averageRating: number
}

/** Compact card linking to a work's page, with its cover and average rating. */
export function WorkCard({ work, averageRating }: WorkCardProps) {
  return (
    <Link to={`/works/${work.id}`} className="work-card">
      <WorkCover work={work} />
      <span className="work-card__title">{work.title}</span>
      <span className="work-card__meta muted">
        {work.year ?? 'Ano desconhecido'} · {KIND_LABELS[work.kind]}
      </span>
      <StarRating value={averageRating} label="Média" />
    </Link>
  )
}
