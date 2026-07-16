import {
  ButtonColour,
  ButtonComponent,
  ButtonPriority,
} from '@vaad1st/component.atom.button'
import { useNavigate, useParams } from '@tanstack/react-router'
import { format, parseISO } from 'date-fns'

import { AppLoader } from '../../components/AppLoader'
import { parseBookingSearch } from '../../domain/bookingSearch'
import { useRewardWatch } from '../../repository/RewardWatchContext'
import { AlertNotFound } from './AlertFormPage'

export function NotificationPage() {
  const navigate = useNavigate()
  const { notificationId } = useParams({ strict: false }) as { notificationId: string }
  const { state, isLoading, error, refresh } = useRewardWatch()

  if (error) {
    return (
      <section className="route-error" role="alert">
        <h2>We couldn’t load this notification</h2>
        <p>{error.message}</p>
        <button onClick={() => void refresh()}>Try again</button>
      </section>
    )
  }
  if (isLoading || !state) return <AppLoader fullscreen label="Loading notification" />

  const notification = state.notifications.find(({ id }) => id === notificationId)
  const alert = notification
    ? state.alerts.find(({ id }) => id === notification.alertId)
    : undefined
  const match = notification
    ? state.matches.find(({ id }) => id === notification.matchId)
    : undefined
  const inventory = match
    ? state.inventoryEvents.find(({ id }) => id === match.inventoryEventId)
    : undefined
  if (!notification || !alert || !inventory) return <AlertNotFound />

  const bookingSearch = parseBookingDeepLink(notification.deepLink)

  return (
    <article className="notification-page">
      <div className="match-celebration">
        <p>Flying Club service message</p>
        <h1>Reward seats found</h1>
        <span>We found a match for your watch</span>
      </div>
      <section className="match-ticket" aria-label="Matched reward flight">
        <div
          className="match-ticket__route"
          aria-label={`${inventory.origin} to ${inventory.destination}`}
        >
          <span>{inventory.origin}</span>
          <i aria-hidden="true" />
          <span>{inventory.destination}</span>
        </div>
        <dl>
          <TicketDetail label="Outbound" value={format(parseISO(inventory.outboundDate), 'd MMM yyyy')} />
          {inventory.returnDate ? (
            <TicketDetail label="Return" value={format(parseISO(inventory.returnDate), 'd MMM yyyy')} />
          ) : null}
          <TicketDetail label="Cabin" value={inventory.cabin} />
          <TicketDetail label="Party" value={`${inventory.seatCount} seats`} />
        </dl>
        <div className="match-ticket__price">
          <strong>{inventory.pointsPrice.toLocaleString('en-GB')} points</strong>
          <span>+ £{inventory.taxes.toLocaleString('en-GB')} taxes per booking</span>
        </div>
        <ButtonComponent
          text="Book now"
          priority={ButtonPriority.Primary}
          colour={ButtonColour.Brand}
          onClick={() => void navigate({ to: '/book', search: bookingSearch })}
        />
      </section>

      <div className="notification-previews">
        {notification.channels.includes('email') ? (
          <NotificationPreview channel="Email" title="Reward seats found">
            {inventory.origin} to {inventory.destination} in {inventory.cabin} for {inventory.seatCount} seats.
          </NotificationPreview>
        ) : null}
        {notification.channels.includes('push') ? (
          <NotificationPreview channel="Push" title="Your reward seats are ready">
            {inventory.origin} to {inventory.destination} matched your Red Seat Alert.
          </NotificationPreview>
        ) : null}
      </div>
    </article>
  )
}

function TicketDetail({ label, value }: { label: string; value: string }) {
  return <div><dt>{label}</dt><dd>{value}</dd></div>
}

function NotificationPreview({
  channel,
  title,
  children,
}: React.PropsWithChildren<{ channel: string; title: string }>) {
  return (
    <section className={`notification-preview notification-preview--${channel.toLowerCase()}`} aria-label={`${channel} preview`}>
      <span>{channel} preview</span>
      <strong>{title}</strong>
      <p>{children}</p>
    </section>
  )
}

function parseBookingDeepLink(deepLink: string) {
  const params = new URL(deepLink, 'https://red-seat-alert.local').searchParams
  return parseBookingSearch(params)
}
