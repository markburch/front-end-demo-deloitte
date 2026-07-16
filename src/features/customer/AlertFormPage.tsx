import { useNavigate, useParams } from '@tanstack/react-router'
import { useState } from 'react'

import { AppLoader } from '../../components/AppLoader'
import type { AlertDraft } from '../../domain/types'
import { useRewardWatch } from '../../repository/RewardWatchContext'
import { AlertForm, createDefaultAlertDraft } from './AlertForm'

interface AlertFormPageProps {
  mode: 'create' | 'edit'
}

export function AlertFormPage({ mode }: AlertFormPageProps) {
  const navigate = useNavigate()
  const params = useParams({ strict: false }) as { alertId?: string }
  const { state, isLoading, error, pendingAction, actions, refresh } = useRewardWatch()
  const [submitError, setSubmitError] = useState<string | null>(null)

  if (error) {
    return (
      <section className="route-error" role="alert">
        <h2>We couldn’t load this alert</h2>
        <p>{error.message}</p>
        <button onClick={() => void refresh()}>Try again</button>
      </section>
    )
  }
  if (isLoading || !state) return <AppLoader fullscreen label="Loading alert form" />

  const existing = mode === 'edit'
    ? state.alerts.find(({ id }) => id === params.alertId)
    : undefined

  if (mode === 'edit' && !existing) return <AlertNotFound />
  if (existing && existing.status !== 'Watching') {
    return (
      <section className="route-error">
        <h2>This alert can no longer be edited</h2>
        <p>Only alerts that are still watching can be changed.</p>
        <a href={`/alerts/${existing.id}`}>Back to alert details</a>
      </section>
    )
  }

  async function submit(draft: AlertDraft) {
    setSubmitError(null)
    try {
      const alert = mode === 'create'
        ? await actions.createAlert(draft)
        : await actions.updateAlert(existing!.id, draft)
      await navigate({
        to: '/alerts/$alertId',
        params: { alertId: alert.id },
        search: mode === 'create'
          ? { created: true, updated: false }
          : { created: false, updated: true },
      })
    } catch (submitFailure) {
      setSubmitError(
        submitFailure instanceof Error
          ? submitFailure.message
          : 'Please try saving your alert again.',
      )
    }
  }

  return (
    <div className="alert-editor">
      <p className="page-eyebrow">Red Seat Alert</p>
      <h1>{mode === 'create' ? 'Create a reward seat alert' : 'Edit reward seat alert'}</h1>
      <p className="page-intro">
        We’ll monitor reward availability and let you know when an eligible match appears.
      </p>
      <AlertForm
        key={existing?.id ?? 'new-alert'}
        airports={state.airports}
        initialDraft={existing ?? createDefaultAlertDraft()}
        today={state.today}
        submitLabel={mode === 'create' ? 'Create alert' : 'Save changes'}
        isSubmitting={pendingAction === 'create' || pendingAction === 'update'}
        submitError={submitError}
        onSubmit={(draft) => void submit(draft)}
      />
    </div>
  )
}

export function AlertNotFound() {
  return (
    <section className="not-found-state">
      <p className="page-eyebrow">Red Seat Alert</p>
      <h1>Alert not found</h1>
      <p>This alert may have been permanently deleted or the link may be incorrect.</p>
      <a href="/">Back to your alerts</a>
    </section>
  )
}
