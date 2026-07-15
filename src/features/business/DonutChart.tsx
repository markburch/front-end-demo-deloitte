interface DonutChartItem {
  label: string
  value: number
  valueLabel: string
}

interface DonutChartProps {
  title: string
  description: string
  items: DonutChartItem[]
}

export function DonutChart({ title, description, items }: DonutChartProps) {
  const total = items.reduce((sum, { value }) => sum + value, 0)

  return (
    <section className="analysis-card donut-chart" aria-label={title}>
      <div className="analysis-card__heading">
        <h2>{title}</h2>
        <p>{description}</p>
      </div>
      <div className="donut-chart__body">
        <div className="donut-chart__graphic" aria-hidden="true">
          <strong>{total}</strong>
          <span>seats watched</span>
        </div>
        <ul>
          {items.map(({ label, valueLabel }, index) => (
            <li key={label}>
              <span className={`donut-chart__key donut-chart__key--${index + 1}`} />
              <span>{label}</span>
              <strong>{valueLabel}</strong>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
