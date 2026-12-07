import type { Work } from '../domain/types'
import { isSafeImageUrl } from '../domain/cover'
import { ALLOW_LOCAL_HTTP } from '../config'

interface WorkCoverProps {
  work: Pick<Work, 'title' | 'coverUrl'>
  className?: string
}

/** Cover from the catalog when its address is safe, otherwise a neutral placeholder with the title's initials. */
export function WorkCover({ work, className = '' }: WorkCoverProps) {
  if (work.coverUrl && isSafeImageUrl(work.coverUrl, ALLOW_LOCAL_HTTP)) {
    return (
      <img
        className={`work-cover ${className}`}
        src={work.coverUrl}
        alt={`Capa de ${work.title}`}
        loading="lazy"
        referrerPolicy="no-referrer"
      />
    )
  }
  const initials = work.title.split(/\s+/).slice(0, 2).map((word) => word[0]).join('').toUpperCase()
  return (
    <div className={`work-cover work-cover--placeholder ${className}`} role="img" aria-label={`Capa de ${work.title} (sem imagem)`}>
      <span>{initials}</span>
    </div>
  )
}
