import { Link } from 'react-router-dom'
import type { Work } from '../domain/types'
import { WorkCover } from './WorkCover'

interface TopShowcaseProps {
  title: string
  works: Work[]
  /** True when the member picked these works; false when they are the automatic best rated. */
  manual: boolean
  emptyText: string
}

/** Ranked covers of a member's favourite films or games, like the showcase on a game-platform profile. */
export function TopShowcase({ title, works, manual, emptyText }: TopShowcaseProps) {
  return (
    <section className="panel top-showcase" aria-label={title}>
      <div className="panel-head">
        <h2>{title}</h2>
        <span className="muted">{manual ? 'Escolhidos pelo membro' : 'Automático: melhores notas'}</span>
      </div>
      {works.length === 0 ? (
        <p className="empty">{emptyText}</p>
      ) : (
        <ol className="top-showcase__list">
          {works.map((work, index) => (
            <li key={work.id} className="top-showcase__item">
              <span className="top-showcase__rank" aria-hidden="true">
                {index + 1}
              </span>
              <Link to={`/works/${work.id}`} className="top-showcase__link">
                <WorkCover work={work} />
                <span className="top-showcase__name">{work.title}</span>
              </Link>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}
