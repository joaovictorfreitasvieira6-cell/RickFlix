import type { Work } from '../domain/types'
import { isSafeImageUrl } from '../domain/cover'
import { ALLOW_LOCAL_HTTP } from '../config'
import { EngravingCover } from './EngravingCover'
import { useCoverUrl } from '../titles/useCoverUrl'

interface WorkCoverProps {
  work: Work
  className?: string
}

/** The work's cover when its address is safe, otherwise an engraving-style placeholder. */
export function WorkCover({ work, className = '' }: WorkCoverProps) {
  const coverUrl = useCoverUrl(work)
  if (coverUrl && isSafeImageUrl(coverUrl, ALLOW_LOCAL_HTTP)) {
    return (
      <img
        className={`work-cover ${className}`}
        src={coverUrl}
        alt={`Capa de ${work.title}`}
        loading="lazy"
        referrerPolicy="no-referrer"
      />
    )
  }
  return <EngravingCover work={work} className={className} />
}
