import { useState } from 'react'

import { AppLoader } from '../../components/AppLoader'
import {
  selectDemandByMonth,
  selectDemandRows,
  selectPartySizeDistribution,
  selectRoutePressure,
  type DemandFilters as DemandFilterValues,
} from '../../domain/selectors'
import type { RewardWatchState } from '../../domain/types'
import { useRewardWatch } from '../../repository/RewardWatchContext'
import { BarChart } from './BarChart'
import { BusinessError } from './BusinessError'
import { DemandFilters } from './DemandFilters'
import { DemandTable } from './DemandTable'

export function DemandPage() {
  const { state, isLoading, error, refresh } = useRewardWatch()
  const [filters, setFilters] = useState<DemandFilterValues>({})

  if (error) return <BusinessError message={error.message} onRetry={() => void refresh()} />
  if (isLoading || !state) {
    return (
      <AppLoader
        fullscreen
        label="Loading reward demand"
        testId="tailfin-loader-business-demand"
      />
    )
  }

  const allRows = selectRoutePressure(state)
  const rows = selectDemandRows(state, filters)
  const analysisState = stateWithFilteredAlerts(state, filters)
  const months = selectDemandByMonth(analysisState)
  const parties = selectPartySizeDistribution(analysisState)
  const reset = () => setFilters({})

  return (
    <div className="business-page demand-page">
      <header className="business-page__heading">
        <div>
          <p className="business-eyebrow">Demand intelligence / active watches</p>
          <h1>Reward demand explorer</h1>
          <p>Find where customer intent is outpacing reward seat inventory.</p>
        </div>
        <strong className="demand-page__count">{rows.length} demand signals</strong>
      </header>

      <DemandFilters rows={allRows} filters={filters} onChange={setFilters} onReset={reset} />

      <div className="analysis-grid analysis-grid--demand demand-breakdowns">
        <BarChart
          title="Travel month demand"
          description="Requested seats for the current filter selection."
          items={months.map((month) => ({
            label: month.month,
            value: month.requestedSeats,
            valueLabel: `${month.alerts} alerts · ${month.requestedSeats} seats`,
          }))}
        />
        <BarChart
          title="Party size demand"
          description="Group sizes represented by the current selection."
          items={parties.map((party) => ({
            label: `${party.partySize} traveller${party.partySize === 1 ? '' : 's'}`,
            value: party.requestedSeats,
            valueLabel: `${party.alerts} alerts · ${party.requestedSeats} seats`,
          }))}
        />
      </div>

      <div className="demand-table-heading">
        <div>
          <p className="business-eyebrow">Route pressure</p>
          <h2>Requested seats versus available rewards</h2>
        </div>
        <p>A ratio above 1.0× signals more requested seats than matched inventory.</p>
      </div>
      <DemandTable rows={rows} />
    </div>
  )
}

function stateWithFilteredAlerts(
  state: RewardWatchState,
  filters: DemandFilterValues,
): RewardWatchState {
  const alerts = state.alerts.filter((alert) => {
    const route = `${alert.origin}-${alert.destination}`
    return (
      (alert.status === 'Watching' || alert.status === 'Match found') &&
      (!filters.route || filters.route === route) &&
      (!filters.cabin || filters.cabin === alert.cabin) &&
      (!filters.month || filters.month === alert.outboundDate.slice(0, 7))
    )
  })
  return { ...state, alerts }
}
