interface SparklineProps {
  values: number[]
  width?: number
  height?: number
  label: string
}

/** Small line chart of values in SVG. Draws nothing meaningful for fewer than two points. */
export function Sparkline({ values, width = 160, height = 48, label }: SparklineProps) {
  if (values.length < 2) return <p className="muted">Poucos dados para o gráfico.</p>
  const max = Math.max(...values, 5)
  const step = width / (values.length - 1)
  const points = values
    .map((value, index) => `${(index * step).toFixed(1)},${(height - (value / max) * (height - 4) - 2).toFixed(1)}`)
    .join(' ')
  return (
    <svg className="sparkline" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label}>
      <polyline points={points} fill="none" stroke="var(--portal-green)" strokeWidth="2" />
    </svg>
  )
}

interface DistributionProps {
  counts: number[]
}

/** Horizontal bars for how many reviews gave each star value (1 to 5). */
export function RatingDistribution({ counts }: DistributionProps) {
  const total = counts.reduce((sum, count) => sum + count, 0)
  return (
    <ul className="distribution" aria-label="Distribuição das notas">
      {/* counts[0] holds the 1-star total; show 5 stars first. */}
      {counts
        .map((count, index) => ({ count, stars: index + 1 }))
        .reverse()
        .map(({ count, stars }) => {
          const percent = total === 0 ? 0 : Math.round((count / total) * 100)
          return (
            <li key={stars} className="distribution__row">
              <span>{stars}★</span>
              <div className="distribution__track">
                <div className="distribution__fill" style={{ width: `${percent}%` }} />
              </div>
              <span className="muted">{count}</span>
            </li>
          )
        })}
    </ul>
  )
}
