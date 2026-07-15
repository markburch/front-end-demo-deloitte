interface MetricCardProps {
  label: string
  value: string
  detail: string
  tone?: 'standard' | 'priority' | 'positive'
}

export function MetricCard({
  label,
  value,
  detail,
  tone = 'standard',
}: MetricCardProps) {
  return (
    <li className={`metric-card metric-card--${tone}`} role="group" aria-label={label}>
      <span className="metric-card__label">{label}</span>
      <strong className="metric-card__value">{value}</strong>
      <span className="metric-card__detail">{detail}</span>
    </li>
  )
}
