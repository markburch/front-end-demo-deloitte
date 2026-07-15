import {
  ButtonColour,
  ButtonComponent,
  ButtonPriority,
} from '@vaad1st/component.atom.button'
import { CheckboxComponent } from '@vaad1st/component.atom.checkbox'
import '@vaad1st/component.atom.checkbox/dist/index.css'
import { AlertComponent, AlertStatus } from '@vaad1st/component.molecule.alert'
import { Link, useSearch } from '@tanstack/react-router'
import { useState } from 'react'

import { AppLoader } from '../../components/AppLoader'
import { StatusBadge } from '../../components/StatusBadge'
import type { BookingSearch } from '../../domain/bookingSearch'
import { useRewardWatch } from '../../repository/RewardWatchContext'
import { AlertNotFound } from './AlertFormPage'
import { BookingSummary } from './BookingSummary'

const BOOKING_FEE = 35
const SEAT_PRICE = 40
const BAG_PRICE = 55

export function BookingPage() {
  const search = useSearch({ strict: false }) as BookingSearch
  const { state, isLoading, error, pendingAction, actions, refresh } = useRewardWatch()
  const [chooseSeats, setChooseSeats] = useState(false)
  const [addBag, setAddBag] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)

  if (error) {
    return (
      <section className="route-error" role="alert">
        <h2>We couldn’t load this booking</h2>
        <p>{error.message}</p>
        <button onClick={() => void refresh()}>Try again</button>
      </section>
    )
  }
  if (isLoading || !state) return <AppLoader label="Loading reward booking" />

  const notification = state.notifications.find(({ id }) => id === search.notificationId)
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

  const member = state.members.find(({ id }) => id === alert.memberId)
  const existingBooking = state.bookings.find(({ alertId }) => alertId === alert.id)
  const ancillaryRevenue = (chooseSeats ? SEAT_PRICE : 0) + (addBag ? BAG_PRICE : 0)
  const notificationId = notification.id
  const pointsPrice = inventory.pointsPrice
  const taxes = inventory.taxes

  async function completeBooking() {
    setActionError(null)
    try {
      await actions.completeBooking(notificationId, {
        pointsSpent: pointsPrice,
        taxes,
        fees: BOOKING_FEE,
        ancillaryRevenue,
      })
    } catch (failure) {
      setActionError(failure instanceof Error ? failure.message : 'Please try again.')
    }
  }

  if (existingBooking) {
    return (
      <article className="booking-confirmation">
        <p className="page-eyebrow">Simulated booking</p>
        <h1>Booking confirmed</h1>
        <StatusBadge status="Booked" />
        <p>Your reward flight is now linked to this Reward Seat Watch alert.</p>
        <div className="booking-confirmation__actions">
          <a href={`/alerts/${alert.id}`}>View your alert</a>
          <Link to="/business">Open business overview</Link>
        </div>
      </article>
    )
  }

  return (
    <article className="booking-page">
      <p className="page-eyebrow">Reward flight checkout</p>
      <h1>Complete your reward booking</h1>
      <p className="booking-page__member">
        {member?.firstName ?? 'Flying Club member'} · {member?.pointsBalance.toLocaleString('en-GB')} points available
      </p>
      <AlertComponent status={AlertStatus.Information} title="Prototype checkout">
        This is a simulated booking. No points or money will be taken.
      </AlertComponent>
      {actionError ? (
        <AlertComponent status={AlertStatus.Error} title="We couldn’t complete this booking">
          {actionError}
        </AlertComponent>
      ) : null}

      <BookingSummary
        search={search}
        pointsPrice={inventory.pointsPrice}
        taxes={inventory.taxes}
        fees={BOOKING_FEE}
        ancillaryRevenue={ancillaryRevenue}
      />

      <section className="booking-extras" aria-labelledby="booking-extras-heading">
        <h2 id="booking-extras-heading">Add extras</h2>
        <CheckboxComponent
          id="choose-seats"
          label={`Choose seats · £${SEAT_PRICE}`}
          checked={chooseSeats}
          onChange={(event) => setChooseSeats(event.target.checked)}
        />
        <CheckboxComponent
          id="add-bag"
          label={`Add checked bag · £${BAG_PRICE}`}
          checked={addBag}
          onChange={(event) => setAddBag(event.target.checked)}
        />
      </section>

      <div className="booking-page__actions" aria-live="polite">
        <ButtonComponent
          text="Complete simulated booking"
          priority={ButtonPriority.Primary}
          colour={ButtonColour.Brand}
          disabled={pendingAction === 'book'}
          onClick={() => void completeBooking()}
        />
        {pendingAction === 'book' ? (
          <AppLoader label="Completing reward booking" testId="tailfin-loader-booking" />
        ) : null}
      </div>
    </article>
  )
}
