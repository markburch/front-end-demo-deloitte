import { format, parseISO } from 'date-fns'

import { StatusBadge } from '../../components/StatusBadge'
import type { Airport, RewardAlert } from '../../domain/types'

interface AlertCardProps {
  alert: RewardAlert
  airports: Airport[]
}

export function AlertCard({ alert, airports }: AlertCardProps) {
  const origin = airports.find(({ code }) => code === alert.origin)
  const destination = airports.find(({ code }) => code === alert.destination)

  return (
    <article className="alert-card">
      <div className="alert-card__topline">
        <p className="alert-card__route">
          <span>{alert.origin}</span>
          <span aria-hidden="true">→</span>
          <span>{alert.destination}</span>
          <span className="sr-only">{alert.origin} to {alert.destination}</span>
        </p>
        <StatusBadge status={alert.status} />
      </div>
      <p className="alert-card__cities">{origin?.city} to {destination?.city}</p>
      <dl className="alert-card__metadata">
        <div>
          <dt>Travel</dt>
          <dd>{formatDateRange(alert.outboundStart, alert.outboundEnd)}</dd>
        </div>
        <div>
          <dt>Cabin</dt>
          <dd>{alert.cabin}</dd>
        </div>
        <div>
          <dt>Party</dt>
          <dd>{alert.seats} {alert.seats === 1 ? 'seat' : 'seats'}</dd>
        </div>
      </dl>
      <a className="alert-card__link" href={`/alerts/${alert.id}`}>
        View alert <span aria-hidden="true">→</span>
      </a>
    </article>
  )
}

function formatDateRange(start: string, end: string) {
  const formattedStart = format(parseISO(start), 'd MMM yyyy')
  if (start === end) return formattedStart
  return `${formattedStart} – ${format(parseISO(end), 'd MMM yyyy')}`
}
