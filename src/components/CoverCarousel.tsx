import type { Work } from '../domain/types'
import { WorkCover } from './WorkCover'

interface CoverCarouselProps {
  works: Work[]
  selectedId: string | null
  onSelect: (workId: string) => void
}

const COVERS_EACH_SIDE = 2

/** Strip of covers around the selected one, which is enlarged in the centre (as in the reference). */
export function CoverCarousel({ works, selectedId, onSelect }: CoverCarouselProps) {
  if (works.length === 0) return <p className="empty">Nenhuma obra para mostrar.</p>

  const selectedIndex = Math.max(
    0,
    works.findIndex((work) => work.id === selectedId),
  )
  const visible = works.slice(Math.max(0, selectedIndex - COVERS_EACH_SIDE), selectedIndex + COVERS_EACH_SIDE + 1)
  const previous = works[Math.max(0, selectedIndex - 1)]
  const next = works[Math.min(works.length - 1, selectedIndex + 1)]

  return (
    <div className="carousel" role="region" aria-label="Carrossel de capas">
      <div className="carousel__row">
        {visible.map((work) => {
          const isSelected = work.id === works[selectedIndex].id
          return (
            <button
              key={work.id}
              type="button"
              className={isSelected ? 'carousel__item carousel__item--active' : 'carousel__item'}
              onClick={() => onSelect(work.id)}
              aria-pressed={isSelected}
              aria-label={work.title}
            >
              <WorkCover work={work} />
            </button>
          )
        })}
      </div>
      <div className="carousel__controls">
        <button
          type="button"
          onClick={() => onSelect(previous.id)}
          aria-label="Obra anterior"
          disabled={selectedIndex === 0}
        >
          ‹
        </button>
        <button
          type="button"
          onClick={() => onSelect(next.id)}
          aria-label="Próxima obra"
          disabled={selectedIndex === works.length - 1}
        >
          ›
        </button>
      </div>
    </div>
  )
}
