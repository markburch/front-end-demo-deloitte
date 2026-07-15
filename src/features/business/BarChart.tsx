interface BarChartItem {
  label: string
  value: number
  valueLabel: string
}

interface BarChartProps {
  title: string
  description: string
  items: BarChartItem[]
}

export function BarChart({ title, description, items }: BarChartProps) {
  const maximum = Math.max(...items.map(({ value }) => value), 1)

  return (
    <section className="analysis-card bar-chart" aria-label={title}>
      <div className="analysis-card__heading">
        <h2>{title}</h2>
        <p>{description}</p>
      </div>
      <ul className="bar-chart__list">
        {items.map(({ label, value, valueLabel }) => (
          <li key={label}>
            <div className="bar-chart__labels">
              <span>{label}</span>
              <strong>{valueLabel}</strong>
            </div>
            <span className="bar-chart__track" aria-hidden="true">
              <span style={{ width: `${Math.max((value / maximum) * 100, 2)}%` }} />
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}
