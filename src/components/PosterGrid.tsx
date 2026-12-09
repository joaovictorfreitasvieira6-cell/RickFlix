import { Link } from 'react-router-dom'
import type { ExternalWorkResult } from '../domain/externalWork'
import { asWork, titleUrl } from '../titles/titlePaths'
import { WorkCover } from './WorkCover'

/** Covers that open the title's page. */
export function PosterGrid({ results }: { results: ExternalWorkResult[] }) {
  return (
    <ul className="card-grid poster-grid">
      {results.map((result) => (
        <li key={`${result.kind}-${result.externalId}`}>
          <Link to={titleUrl(result)} className="work-card">
            <WorkCover work={asWork(result)} />
            <span className="work-card__title">{result.title}</span>
            <span className="work-card__meta muted">{result.year ?? 'Ano desconhecido'}</span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
