import type { DemandRow } from '../../domain/selectors'

interface DemandTableProps {
  rows: DemandRow[]
}

export function DemandTable({ rows }: DemandTableProps) {
  return (
    <section
      className="demand-results"
      aria-label="Demand results"
      tabIndex={0}
    >
      {rows.length === 0 ? (
        <div className="demand-empty">
          <span aria-hidden="true">0</span>
          <h2>No demand matches these filters</h2>
          <p>Reset or broaden the filters above to see customer pressure.</p>
        </div>
      ) : (
        <table>
          <caption>Route demand and reward inventory</caption>
          <thead>
            <tr>
              <th scope="col">Route</th>
              <th scope="col">Cabin</th>
              <th scope="col">Month</th>
              <th scope="col">Requested</th>
              <th scope="col">Available</th>
              <th scope="col">Pressure</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                key={`${row.route}-${row.cabin}-${row.month}`}
                aria-label={`${row.route} ${row.cabin} ${row.month}`}
              >
                <th scope="row">{row.route}</th>
                <td data-label="Cabin">{row.cabin}</td>
                <td data-label="Month">{row.month}</td>
                <td data-label="Requested">{row.requestedSeats}</td>
                <td data-label="Available">{row.availableSeats}</td>
                <td data-label="Pressure">
                  <strong className={row.pressureRatio >= 3 ? 'pressure-high' : ''}>
                    {row.pressureRatio.toFixed(1)}×
                  </strong>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  )
}
