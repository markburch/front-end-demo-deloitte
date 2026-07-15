import {
  ButtonColour,
  ButtonComponent,
  ButtonPriority,
} from '@vaad1st/component.atom.button'
import { AlertComponent, AlertStatus } from '@vaad1st/component.molecule.alert'
import '@vaad1st/component.molecule.alert/dist/index.css'
import { useNavigate, useParams, useSearch } from '@tanstack/react-router'
import { format, parseISO } from 'date-fns'
import { useEffect, useRef, useState } from 'react'

import { AppLoader } from '../../components/AppLoader'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { StatusBadge } from '../../components/StatusBadge'
import type { RewardAlert } from '../../domain/types'
import { useRewardWatch } from '../../repository/RewardWatchContext'
import { AlertNotFound } from './AlertFormPage'
import { MatchSimulator } from './MatchSimulator'

export function AlertDetailPage() {
  const navigate = useNavigate()
  const { alertId } = useParams({ strict: false }) as { alertId: string }
  const search = useSearch({ strict: false }) as { created?: boolean; updated?: boolean }
  const { state, isLoading, error, pendingAction, actions, refresh } = useRewardWatch()
  const [dialog, setDialog] = useState<'cancel' | 'delete' | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    if (!isLoading && (search.created || search.updated)) {
      headingRef.current?.focus()
    }
  }, [isLoading, search.created, search.updated])

  if (error) {
    return (
      <section className="route-error" role="alert">
        <h2>We couldn’t load this alert</h2>
        <p>{error.message}</p>
        <button onClick={() => void refresh()}>Try again</button>
      </section>
    )
  }
  if (isLoading || !state) return <AppLoader label="Loading alert details" />

  const alert = state.alerts.find(({ id }) => id === alertId)
  if (!alert) return <AlertNotFound />
  const origin = state.airports.find(({ code }) => code === alert.origin)
  const destination = state.airports.find(({ code }) => code === alert.destination)

  async function cancelAlert() {
    setActionError(null)
    try {
      await actions.cancelAlert(alert!.id)
      setDialog(null)
    } catch (failure) {
      setActionError(toMessage(failure))
      setDialog(null)
    }
  }

  async function deleteAlert() {
    setActionError(null)
    try {
      await actions.deleteAlert(alert!.id)
      await navigate({ to: '/' })
    } catch (failure) {
      setActionError(toMessage(failure))
      setDialog(null)
    }
  }

  const title = `${origin?.city ?? alert.origin} to ${destination?.city ?? alert.destination}`

  return (
    <article className="alert-detail">
      {search.created ? (
        <div className="creation-confirmation">
          <p>Alert created</p>
          <h1 ref={headingRef} tabIndex={-1}>Your watch is live</h1>
          <p>We’ll check your chosen route and send a service notification when a match appears.</p>
        </div>
      ) : (
        <>
          <p className="page-eyebrow">Your reward seat alert</p>
          <h1 ref={headingRef} tabIndex={search.updated ? -1 : undefined}>{title}</h1>
        </>
      )}
      {search.created ? <h2 className="alert-detail__route">{title}</h2> : null}
      {search.updated ? (
        <AlertComponent status={AlertStatus.Success} title="Alert updated">
          Your latest preferences are now being watched.
        </AlertComponent>
      ) : null}
      {actionError ? (
        <AlertComponent status={AlertStatus.Error} title="We couldn’t update this alert">
          {actionError}
        </AlertComponent>
      ) : null}

      <div className="alert-detail__status">
        <StatusBadge status={alert.status} />
        <span>Created {format(parseISO(alert.createdAt), 'd MMM yyyy')}</span>
      </div>
      <p className="sr-only" role="status" aria-live="polite">
        Alert status: {alert.status}
      </p>

      <dl className="settings-grid">
        <Setting label="Route" value={`${alert.origin} to ${alert.destination}`} />
        <Setting label="Journey" value={alert.journeyType === 'return' ? 'Return' : 'One-way'} />
        <Setting label="Outbound dates" value={formatRange(alert.outboundStart, alert.outboundEnd)} />
        {alert.journeyType === 'return' && alert.returnStart && alert.returnEnd ? (
          <Setting label="Return dates" value={formatRange(alert.returnStart, alert.returnEnd)} />
        ) : null}
        <Setting label="Cabin" value={alert.cabin} />
        <Setting label="Party" value={`${alert.seats} seat${alert.seats === 1 ? '' : 's'}`} />
        <Setting
          label="Date flexibility"
          value={alert.flexibility.dateWindowDays === 0
            ? 'Exact dates only'
            : `Within ${alert.flexibility.dateWindowDays} days`}
        />
        <Setting label="Smart matching" value={flexibilityText(alert)} />
        <Setting label="Notifications" value={notificationText(alert)} />
        <Setting label="Privacy" value={`Marketing offers ${alert.marketingConsent ? 'on' : 'off'}`} />
      </dl>

      {alert.status === 'Watching' ? (
        <MatchSimulator
          alert={alert}
          airports={state.airports}
          onMatched={({ notification }) => void navigate({
            to: '/notification/$notificationId',
            params: { notificationId: notification.id },
          })}
        />
      ) : null}

      <div className="detail-actions" aria-live="polite">
        {alert.status === 'Watching' ? (
          <ButtonComponent
            text="Edit alert"
            priority={ButtonPriority.Primary}
            colour={ButtonColour.Brand}
            onClick={() => void navigate({
              to: '/alerts/$alertId/edit',
              params: { alertId: alert.id },
            })}
          />
        ) : null}
        {alert.status === 'Watching' || alert.status === 'Match found' ? (
          <ButtonComponent
            text="Cancel alert"
            priority={ButtonPriority.Secondary}
            colour={ButtonColour.Brand}
            onClick={() => setDialog('cancel')}
          />
        ) : null}
        <ButtonComponent
          text="Permanently delete"
          priority={ButtonPriority.Link}
          colour={ButtonColour.Brand}
          onClick={() => setDialog('delete')}
        />
        {pendingAction === 'cancel' || pendingAction === 'delete' ? (
          <AppLoader label="Updating alert" testId="tailfin-loader-alert-action" />
        ) : null}
      </div>

      <ConfirmDialog
        isOpen={dialog === 'cancel'}
        title="Cancel this alert?"
        description="We’ll stop watching, but keep the alert in your history."
        confirmLabel="Cancel alert"
        onConfirm={() => void cancelAlert()}
        onClose={() => setDialog(null)}
      />
      <ConfirmDialog
        isOpen={dialog === 'delete'}
        title="Permanently delete this alert?"
        description="This removes the alert and any linked matches or notifications. This cannot be undone."
        confirmLabel="Delete permanently"
        onConfirm={() => void deleteAlert()}
        onClose={() => setDialog(null)}
      />
    </article>
  )
}

function Setting({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  )
}

function formatRange(start: string, end: string) {
  return `${format(parseISO(start), 'd MMM yyyy')} to ${format(parseISO(end), 'd MMM yyyy')}`
}

function notificationText(alert: RewardAlert) {
  if (alert.notifications.email && alert.notifications.push) return 'Email and push'
  return alert.notifications.email ? 'Email' : 'Push'
}

function flexibilityText(alert: RewardAlert) {
  const enabled = [
    alert.flexibility.nearbyAirports && 'nearby airports',
    alert.flexibility.alternativeCabin && 'alternative cabin',
    alert.flexibility.splitSeats && 'split seats',
    alert.flexibility.outboundOnly && 'outbound only',
  ].filter(Boolean)
  return enabled.length > 0 ? enabled.join(', ') : 'Exact route, cabin and party only'
}

function toMessage(failure: unknown) {
  return failure instanceof Error ? failure.message : 'Please try again.'
}
