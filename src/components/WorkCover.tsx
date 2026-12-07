import type { Work } from '../domain/types'
import { isSafeImageUrl } from '../domain/cover'
import { ALLOW_LOCAL_HTTP } from '../config'
import { EngravingCover } from './EngravingCover'

interface WorkCoverProps {
  work: Work
  className?: string
}

/** Cover from the catalog when its address is safe, otherwise an engraving-style placeholder. */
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
  return <EngravingCover work={work} className={className} />
}
