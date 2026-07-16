import {
  ButtonColour,
  ButtonComponent,
  ButtonPriority,
} from '@vaad1st/component.atom.button'
import '@vaad1st/component.atom.button/dist/index.css'

import { AppLoader } from '../../components/AppLoader'
import { EmptyState } from '../../components/EmptyState'
import type { RewardAlert } from '../../domain/types'
import { useRewardWatch } from '../../repository/RewardWatchContext'
import { AlertCard } from './AlertCard'

const activeStatuses = new Set(['Watching', 'Match found'])

export function AlertsPage() {
  const { state, isLoading, error, refresh } = useRewardWatch()

  if (isLoading) return <AppLoader fullscreen label="Loading Red Seat Alert" />
  if (error || !state) {
    return (
      <section className="customer-error" role="alert">
        <h2>We couldn’t load your watches</h2>
        <p>Your saved alerts are safe. Try loading them again.</p>
        <button type="button" onClick={() => void refresh()}>Try again</button>
      </section>
    )
  }

  const memberAlerts = state.alerts
    .filter(({ memberId }) => memberId === state.currentMemberId)
    .sort(sortByUpdatedDate)
  const active = memberAlerts.filter(({ status }) => activeStatuses.has(status))
  const history = memberAlerts.filter(({ status }) => !activeStatuses.has(status))

  return (
    <div className="alerts-page">
      <div className="alerts-page__heading">
        <div>
          <p className="customer-eyebrow">YOUR REWARD JOURNEYS</p>
          <h2>My reward seat alerts</h2>
          <p>We check your routes and let you know when reward seats line up.</p>
        </div>
        <ButtonComponent
          as="a"
          href="/alerts/new"
          text="Create new alert"
          priority={ButtonPriority.Primary}
          colour={ButtonColour.Brand}
        />
      </div>

      {memberAlerts.length === 0 ? (
        <EmptyState
          title="Start watching for reward seats"
          description="Tell us where and when you want to travel. We’ll watch for seats that match."
          actionLabel="Create your first alert"
          actionHref="/alerts/new"
        />
      ) : (
        <>
          <AlertList title="Active watches" alerts={active} airports={state.airports} />
          <AlertList title="Watch history" alerts={history} airports={state.airports} />
        </>
      )}

      <aside className="business-switcher">
        <div>
          <span>INTERNAL DEMO</span>
          <strong>See what Red Seat Alert reveals about demand</strong>
        </div>
        <a href="/business">Switch to business experience →</a>
      </aside>
    </div>
  )
}

interface AlertListProps {
  title: string
  alerts: RewardAlert[]
  airports: Parameters<typeof AlertCard>[0]['airports']
}

function AlertList({ title, alerts, airports }: AlertListProps) {
  if (alerts.length === 0) return null

  return (
    <section className="alert-section" aria-label={title}>
      <div className="alert-section__heading">
        <h3>{title}</h3>
        <span>{alerts.length}</span>
      </div>
      <ul className="alert-grid">
        {alerts.map((alert) => (
          <li key={alert.id}>
            <AlertCard alert={alert} airports={airports} />
          </li>
        ))}
      </ul>
    </section>
  )
}

function sortByUpdatedDate(left: RewardAlert, right: RewardAlert) {
  const leftIsActive = activeStatuses.has(left.status)
  const rightIsActive = activeStatuses.has(right.status)
  if (leftIsActive !== rightIsActive) return leftIsActive ? -1 : 1
  return right.updatedAt.localeCompare(left.updatedAt)
}
