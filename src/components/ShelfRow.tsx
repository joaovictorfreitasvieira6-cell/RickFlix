import { Link } from 'react-router-dom'
import type { Work } from '../domain/types'
import { WorkCover } from './WorkCover'

interface ShelfRowProps {
  title: string
  works: Work[]
  emptyText: string
  /** Optional right-side note, such as a count. */
  note?: string
  linkFor?: (work: Work) => string
  /** Adds a "Ver todos" link to this address. */
  moreHref?: string
}

/** The next page starts at its top, not where this shelf was. */
const toTop = () => {
  document.documentElement.scrollTop = 0
}

/** A horizontal row of covers, like a streaming shelf. Scrolls sideways on small screens. */
export function ShelfRow({
  title,
  works,
  emptyText,
  note,
  moreHref,
  linkFor = (work) => `/works/${work.id}`,
}: ShelfRowProps) {
  return (
    <section className="shelf" aria-label={title}>
      <header className="shelf__head">
        <h2>{title}</h2>
        {note && <span className="muted">{note}</span>}
        {moreHref && (
          <Link to={moreHref} className="shelf__more" aria-label={`Ver todos: ${title}`} onClick={toTop}>
            Ver todos
          </Link>
        )}
      </header>
      {works.length === 0 ? (
        <p className="empty">{emptyText}</p>
      ) : (
        <ul className="shelf__track">
          {works.map((work) => (
            <li key={work.id} className="shelf__item">
              <Link to={linkFor(work)} className="shelf__link">
                <WorkCover work={work} />
                <span className="shelf__title">{work.title}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
