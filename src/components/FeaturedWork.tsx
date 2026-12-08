import { Link } from 'react-router-dom'
import type { Work } from '../domain/types'
import { WorkCover } from './WorkCover'
import { StarRating } from './StarRating'

interface FeaturedWorkProps {
  work: Work
  averageRating: number
  reviewCount: number
}

/** The large hero card at the top of the dashboard: the most recent work, with its synopsis and rating. */
export function FeaturedWork({ work, averageRating, reviewCount }: FeaturedWorkProps) {
  return (
    <section className="featured" aria-labelledby="featured-title">
      <div className="featured__art" aria-hidden="true">
        <WorkCover work={work} className="featured__cover" />
      </div>
      <div className="featured__body">
        <p className="featured__kind">
          {work.kind === 'movie' ? 'Filme' : 'Jogo'} · {work.year ?? 'Ano desconhecido'}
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
        <div className="featured__meta">
          <StarRating value={averageRating} label="Média do grupo" />
          <span className="muted">{reviewCount} avaliação(ões)</span>
        </div>
        <Link to={`/works/${work.id}`} className="button button--primary">
          Ver obra
        </Link>
      </div>
    </section>
  )
}
