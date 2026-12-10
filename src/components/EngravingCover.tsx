import { KIND_LABELS } from '../domain/kinds'
import type { Work } from '../domain/types'
import { hashString, monogramFor, motifFor, rays } from './engravingMotif'
import { paletteFor } from './coverPalette'

interface EngravingCoverProps {
  work: Work
  className?: string
}

/** The engraved central motif: a rising sun over hills, an arch with columns, or a compass rose. */
function Motif({ motif, hatchId, paper }: { motif: number; hatchId: string; paper: string }) {
  const PAPER = paper
  if (motif === 0) {
    return (
      <g>
        <circle cx="100" cy="112" r="38" fill={PAPER} />
        <circle cx="100" cy="112" r="38" fill={`url(#${hatchId})`} />
        {[0, 1, 2, 3].map((line) => (
          <line
            key={line}
            x1="30"
            x2="170"
            y1={176 + line * 9}
            y2={176 + line * 9}
            stroke={PAPER}
            strokeWidth="0.9"
            opacity={0.7 - line * 0.12}
          />
        ))}
        <path d="M30 186 Q62 160 100 178 T170 172" fill="none" stroke={PAPER} strokeWidth="1.2" />
        <path d="M30 186 Q62 160 100 178 T170 172 V200 H30Z" fill={`url(#${hatchId})`} opacity="0.8" />
      </g>
    )
  }
  if (motif === 1) {
    return (
      <g>
        <path
          d="M52 220 V118 Q52 58 100 58 Q148 58 148 118 V220Z"
          fill={`url(#${hatchId})`}
          stroke={PAPER}
          strokeWidth="1.4"
        />
        <path d="M100 58 V220" stroke={PAPER} strokeWidth="0.8" opacity="0.6" />
        <rect x="36" y="220" width="128" height="8" fill={PAPER} opacity="0.85" />
        {[64, 80, 120, 136].map((x) => (
          <line key={x} x1={x} x2={x} y1="96" y2="212" stroke={PAPER} strokeWidth="0.7" opacity="0.5" />
        ))}
      </g>
    )
  }
  return (
    <g>
      {[22, 44, 66].map((radius) => (
        <circle key={radius} cx="100" cy="112" r={radius} fill="none" stroke={PAPER} strokeWidth="0.9" opacity="0.75" />
      ))}
      {rays(100, 112, 16, 74).map((path, index) => (
        <path key={index} d={path} stroke={PAPER} strokeWidth="0.7" opacity="0.6" />
      ))}
      <circle cx="100" cy="112" r="14" fill={`url(#${hatchId})`} stroke={PAPER} strokeWidth="1" />
    </g>
  )
}

/**
 * Placeholder cover drawn as an old engraving: cross-hatched ink on a warm ground, a gold frame,
 * a classical motif and the title's monogram. Drawn in SVG only, so no artwork ships with the app.
 */
export function EngravingCover({ work, className = '' }: EngravingCoverProps) {
  const hatchId = `hatch-${hashString(work.id).toString(36)}`
  const palette = paletteFor(work.id)
  const PAPER = palette.line
  const GOLD = palette.accent
  const GROUND = palette.ground
  const kindLabel = KIND_LABELS[work.kind].toUpperCase()
  return (
    <svg
      className={`work-cover work-cover--engraving ${className}`}
      viewBox="0 0 200 300"
      role="img"
      aria-label={`Capa de ${work.title} (gravura, sem imagem)`}
    >
      <defs>
        <pattern id={hatchId} width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="4" stroke={PAPER} strokeWidth="1" opacity="0.55" />
        </pattern>
      </defs>
      <rect width="200" height="300" fill={GROUND} />
      <rect width="200" height="300" fill={`url(#${hatchId})`} opacity="0.12" />
      <rect x="8" y="8" width="184" height="284" fill="none" stroke={GOLD} strokeWidth="1.5" />
      <rect x="14" y="14" width="172" height="272" fill="none" stroke={GOLD} strokeWidth="0.6" opacity="0.7" />
      <Motif motif={motifFor(work.id)} hatchId={hatchId} paper={palette.line} />
      <line x1="40" x2="160" y1="236" y2="236" stroke={GOLD} strokeWidth="0.8" />
      <text
        x="100"
        y="268"
        textAnchor="middle"
        fontFamily="Georgia, 'Times New Roman', serif"
        fontSize="40"
        fill={PAPER}
      >
        {monogramFor(work.title)}
      </text>
      <text
        x="100"
        y="282"
        textAnchor="middle"
        fontFamily="Georgia, 'Times New Roman', serif"
        fontSize="9"
        letterSpacing="3"
        fill={GOLD}
      >
        {kindLabel}
        {work.year === null ? '' : ` · ${work.year}`}
      </text>
    </svg>
  )
}
