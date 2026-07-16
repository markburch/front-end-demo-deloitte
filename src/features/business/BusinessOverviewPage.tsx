import { Link } from '@tanstack/react-router'

import { AppLoader } from '../../components/AppLoader'
import {
  selectCabinMix,
  selectDemandByMonth,
  selectOverview,
  selectPartySizeDistribution,
  selectRoutePressure,
  selectTopRoutes,
} from '../../domain/selectors'
import { useRewardWatch } from '../../repository/RewardWatchContext'
import { BarChart } from './BarChart'
import { BusinessError } from './BusinessError'
import { DonutChart } from './DonutChart'
import { MetricCard } from './MetricCard'

const currency = new Intl.NumberFormat('en-GB', {
  style: 'currency',
  currency: 'GBP',
  maximumFractionDigits: 0,
})

export function BusinessOverviewPage() {
  const { state, isLoading, error, refresh } = useRewardWatch()

  if (error) return <BusinessError message={error.message} onRetry={() => void refresh()} />
  if (isLoading || !state) {
    return (
      <AppLoader
        fullscreen
        label="Loading business reward intelligence"
        testId="tailfin-loader-business-overview"
      />
    )
  }

  const metrics = selectOverview(state)
  const routes = selectTopRoutes(state).slice(0, 5)
  const cabins = selectCabinMix(state)
  const months = selectDemandByMonth(state)
  const partySizes = selectPartySizeDistribution(state)
  const pressure = selectRoutePressure(state).slice(0, 5)
  const highestPressure = pressure[0]

  return (
    <div className="business-page business-overview">
      <header className="business-page__heading">
        <div>
          <p className="business-eyebrow">Red Seat Alert / Live prototype</p>
          <h1>Red Seat Alert intelligence</h1>
          <p>Turn unfulfilled member searches into inventory, CRM and revenue decisions.</p>
        </div>
        <span className="business-page__stamp">Data refreshed from shared demo store</span>
      </header>

      <ul className="metric-grid" aria-label="Business performance">
        <MetricCard label="Total alerts" value={String(metrics.totalAlerts)} detail="Current records, all statuses" />
        <MetricCard label="Active alerts" value={String(metrics.activeAlerts)} detail="Watching or match found" tone="priority" />
        <MetricCard label="Fulfilled alerts" value={String(metrics.fulfilledAlerts)} detail="Matched or booked" tone="positive" />
        <MetricCard label="Expired alerts" value={String(metrics.expiredAlerts)} detail="Travel window elapsed" />
        <MetricCard label="Bookings" value={String(metrics.bookings)} detail="Linked reward bookings" tone="positive" />
        <MetricCard label="Alert conversion" value={`${(metrics.conversionRate * 100).toFixed(1)}%`} detail="Bookings ÷ all alerts" />
        <MetricCard label="Revenue" value={currency.format(metrics.revenue)} detail="Taxes, fees and ancillaries" tone="positive" />
      </ul>

      {highestPressure ? (
        <section className="pressure-callout" aria-label="Highest unmet demand">
          <div>
            <span className="pressure-callout__rank">Priority 01</span>
            <h2>{highestPressure.route.replace('-', ' → ')}</h2>
            <p>{highestPressure.cabin} · {highestPressure.month}</p>
          </div>
          <div className="pressure-callout__signal">
            <strong>{highestPressure.pressureRatio.toFixed(1)}×</strong>
            <span>demand-to-inventory pressure</span>
          </div>
          <p>{highestPressure.requestedSeats} requested seats · {highestPressure.availableSeats} available</p>
          <Link to="/business/demand">Explore unmet demand</Link>
        </section>
      ) : null}

      <div className="analysis-grid analysis-grid--overview">
        <BarChart
          title="Most watched routes"
          description="Alerts reveal demand before a member abandons their search."
          items={routes.map((route) => ({
            label: route.route,
            value: route.requestedSeats,
            valueLabel: `${route.alerts} alerts · ${route.requestedSeats} seats`,
          }))}
        />
        <DonutChart
          title="Cabin demand"
          description="Requested seats by cabin across all current alerts."
          items={cabins.map((cabin) => ({
            label: cabin.cabin,
            value: cabin.requestedSeats,
            valueLabel: `${cabin.alerts} alerts · ${cabin.requestedSeats} seats`,
          }))}
        />
        <BarChart
          title="Travel month demand"
          description="Forward demand signal by outbound month."
          items={months.map((month) => ({
            label: month.month,
            value: month.requestedSeats,
            valueLabel: `${month.requestedSeats} seats`,
          }))}
        />
        <BarChart
          title="Party size demand"
          description="Groups create a different inventory challenge from solo travellers."
          items={partySizes.map((party) => ({
            label: `${party.partySize} ${party.partySize === 1 ? 'traveller' : 'travellers'}`,
            value: party.requestedSeats,
            valueLabel: `${party.alerts} alerts · ${party.requestedSeats} seats`,
          }))}
        />
      </div>
    </div>
  )
}
