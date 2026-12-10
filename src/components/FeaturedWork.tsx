import { KIND_LABELS } from '../domain/kinds'
import { Link } from 'react-router-dom'
import type { Work } from '../domain/types'
import { WorkCover } from './WorkCover'
import { StarRating } from './StarRating'

interface FeaturedWorkProps {
  work: Work
  averageRating?: number
  reviewCount?: number
  to: string
}

/** The large hero card at the top of the dashboard: a title in evidence, with its synopsis and rating. */
export function FeaturedWork({ work, reviewCount, averageRating, to }: FeaturedWorkProps) {
  return (
    <section className="featured" aria-labelledby="featured-title">
      <div className="featured__art" aria-hidden="true">
        <WorkCover work={work} className="featured__cover" />
      </div>
      <div className="featured__body">
        <p className="featured__kind">
          {KIND_LABELS[work.kind]} · {work.year ?? 'Ano desconhecido'}
        </p>
        <h2 id="featured-title" className="featured__title">
          {work.title}
        </h2>
        <ul className="tags" aria-label="Gêneros">
          {work.genres.slice(0, 4).map((genre) => (
            <li key={genre} className="tag">
              {genre}
            </li>
          ))}
        </ul>
        <p className="featured__synopsis">{work.synopsis}</p>
        {reviewCount ? (
          <div className="featured__meta">
            <StarRating value={averageRating ?? 0} label="Média do grupo" />
            <span className="muted">{reviewCount} avaliação(ões)</span>
          </div>
        ) : null}
        <Link to={to} className="button button--primary">
          Ver obra
        </Link>
      </div>
    </section>
  )
}
