interface StatCardProps {
  label: string
  value: string | number
  hint?: string
}

/** A single metric with a label, shown in the dashboard and profile pages. */
export function StatCard({ label, value, hint }: StatCardProps) {
  return (
    <article className="stat-card">
      <span className="stat-card__label">{label}</span>
      <strong className="stat-card__value">{value}</strong>
      {hint && <span className="stat-card__hint muted">{hint}</span>}
    </article>
  )
}
