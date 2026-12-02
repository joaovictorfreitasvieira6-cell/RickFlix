import type { Work } from '../domain/types'

interface WorkCoverProps {
  work: Work
  className?: string
}

/** Cover image from the URL in the catalog, or a neutral placeholder with the title's initials. */
export function WorkCover({ work, className = '' }: WorkCoverProps) {
  if (work.coverUrl) {
    return <img className={`work-cover ${className}`} src={work.coverUrl} alt={`Capa de ${work.title}`} loading="lazy" />
  }
  const initials = work.title.split(/\s+/).slice(0, 2).map((word) => word[0]).join('').toUpperCase()
  return (
    <div className={`work-cover work-cover--placeholder ${className}`} role="img" aria-label={`Capa de ${work.title} (sem imagem)`}>
      <span>{initials}</span>
    </div>
  )
}
