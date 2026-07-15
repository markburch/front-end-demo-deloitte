import {
  ButtonColour,
  ButtonComponent,
  ButtonPriority,
} from '@vaad1st/component.atom.button'
import '@vaad1st/component.atom.button/dist/index.css'
import { CheckboxComponent } from '@vaad1st/component.atom.checkbox'
import '@vaad1st/component.atom.checkbox/dist/index.css'
import { RadioButtonComponent } from '@vaad1st/component.atom.radio'
import '@vaad1st/component.atom.radio/dist/index.css'
import { SelectFieldComponent } from '@vaad1st/component.atom.select-field'
import '@vaad1st/component.atom.select-field/dist/index.css'
import { TextFieldComponent } from '@vaad1st/component.atom.text-field'
import '@vaad1st/component.atom.text-field/dist/index.css'
import { useEffect, useRef, useState, type FormEvent } from 'react'

import { AppLoader } from '../../components/AppLoader'
import type { Airport, AlertDraft, Cabin } from '../../domain/types'
import {
  validateAlertDraft,
  type AlertDraftErrors,
  type AlertDraftField,
} from '../../domain/validation'

interface AlertFormProps {
  airports: Airport[]
  initialDraft: AlertDraft
  today: string
  submitLabel: string
  isSubmitting?: boolean
  submitError?: string | null
  onSubmit(draft: AlertDraft): void
}

const cabins: Cabin[] = ['Economy', 'Premium', 'Upper Class']

export function AlertForm({
  airports,
  initialDraft,
  today,
  submitLabel,
  isSubmitting = false,
  submitError,
  onSubmit,
}: AlertFormProps) {
  const [draft, setDraft] = useState<AlertDraft>(initialDraft)
  const [errors, setErrors] = useState<AlertDraftErrors>({})
  const [attemptedSubmit, setAttemptedSubmit] = useState(false)
  const errorSummaryRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (attemptedSubmit && Object.keys(errors).length > 0) {
      errorSummaryRef.current?.focus()
    }
  }, [attemptedSubmit, errors])

  function updateField<K extends keyof AlertDraft>(field: K, value: AlertDraft[K]) {
    setDraft((current) => ({ ...current, [field]: value }))
  }

  function updateFlexibility(
    field: keyof AlertDraft['flexibility'],
    value: boolean | number,
  ) {
    setDraft((current) => ({
      ...current,
      flexibility: { ...current.flexibility, [field]: value },
    }))
  }

  function updateNotification(
    field: keyof AlertDraft['notifications'],
    value: boolean,
  ) {
    setDraft((current) => ({
      ...current,
      notifications: { ...current.notifications, [field]: value },
    }))
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const nextErrors = validateAlertDraft(draft, today)
    setAttemptedSubmit(true)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length === 0) onSubmit(normalizeDraft(draft))
  }

  function describedBy(field: AlertDraftField) {
    return errors[field] ? `${String(field)}-error` : undefined
  }

  const airportOptions = airports.map(({ code, city, name }) => ({
    name: `${city} (${code}) - ${name}`,
    value: code,
  }))

  return (
    <form className="alert-form" onSubmit={handleSubmit} noValidate>
      {Object.keys(errors).length > 0 ? (
        <div className="form-error-summary" role="alert" tabIndex={-1} ref={errorSummaryRef}>
          <strong>Check the highlighted fields</strong>
          <p>There are a few details to fix before we can start watching.</p>
        </div>
      ) : null}
      {submitError ? (
        <div className="form-error-summary" role="alert">
          <strong>We couldn’t save your alert</strong>
          <p>{submitError}</p>
        </div>
      ) : null}

      <section className="form-section" aria-labelledby="route-heading">
        <div className="form-section__heading">
          <span>01</span>
          <div>
            <h2 id="route-heading">Where do you want to go?</h2>
            <p>Choose the route you want us to keep watch over.</p>
          </div>
        </div>
        <div className="form-grid form-grid--two">
          <FieldError field="origin" errors={errors}>
            <SelectFieldComponent
              id="origin"
              label="Origin airport"
              placeholder="Choose an airport"
              options={airportOptions}
              value={draft.origin}
              hasError={Boolean(errors.origin)}
              aria-describedby={describedBy('origin')}
              onChange={(event) => updateField('origin', event.target.value)}
            />
          </FieldError>
          <FieldError field="destination" errors={errors}>
            <SelectFieldComponent
              id="destination"
              label="Destination airport"
              placeholder="Choose an airport"
              options={airportOptions}
              value={draft.destination}
              hasError={Boolean(errors.destination)}
              aria-describedby={describedBy('destination')}
              onChange={(event) => updateField('destination', event.target.value)}
            />
          </FieldError>
        </div>
      </section>

      <section className="form-section" aria-labelledby="dates-heading">
        <div className="form-section__heading">
          <span>02</span>
          <div>
            <h2 id="dates-heading">When can you travel?</h2>
            <p>A wider window gives us more chances to find a match.</p>
          </div>
        </div>
        <fieldset className="choice-row">
          <legend>Journey type</legend>
          <RadioButtonComponent
            id="journey-return"
            name="journeyType"
            label="Return journey"
            checked={draft.journeyType === 'return'}
            onChange={() => updateField('journeyType', 'return')}
          />
          <RadioButtonComponent
            id="journey-one-way"
            name="journeyType"
            label="One-way journey"
            checked={draft.journeyType === 'one-way'}
            onChange={() =>
              setDraft((current) => ({
                ...current,
                journeyType: 'one-way',
                returnStart: undefined,
                returnEnd: undefined,
              }))
            }
          />
        </fieldset>
        <div className="form-grid form-grid--two">
          <FieldError field="outboundStart" errors={errors}>
            <TextFieldComponent
              id="outbound-start"
              type="date"
              label="Outbound start"
              min={today}
              value={draft.outboundStart}
              hasError={Boolean(errors.outboundStart)}
              aria-describedby={describedBy('outboundStart')}
              onChange={(event) => updateField('outboundStart', event.target.value)}
            />
          </FieldError>
          <FieldError field="outboundEnd" errors={errors}>
            <TextFieldComponent
              id="outbound-end"
              type="date"
              label="Outbound end"
              min={draft.outboundStart || today}
              value={draft.outboundEnd}
              hasError={Boolean(errors.outboundEnd)}
              aria-describedby={describedBy('outboundEnd')}
              onChange={(event) => updateField('outboundEnd', event.target.value)}
            />
          </FieldError>
          {draft.journeyType === 'return' ? (
            <>
              <FieldError field="returnStart" errors={errors}>
                <TextFieldComponent
                  id="return-start"
                  type="date"
                  label="Return start"
                  min={draft.outboundEnd || today}
                  value={draft.returnStart ?? ''}
                  hasError={Boolean(errors.returnStart)}
                  aria-describedby={describedBy('returnStart')}
                  onChange={(event) => updateField('returnStart', event.target.value)}
                />
              </FieldError>
              <FieldError field="returnEnd" errors={errors}>
                <TextFieldComponent
                  id="return-end"
                  type="date"
                  label="Return end"
                  min={draft.returnStart || draft.outboundEnd || today}
                  value={draft.returnEnd ?? ''}
                  hasError={Boolean(errors.returnEnd)}
                  aria-describedby={describedBy('returnEnd')}
                  onChange={(event) => updateField('returnEnd', event.target.value)}
                />
              </FieldError>
            </>
          ) : null}
        </div>
      </section>

      <section className="form-section" aria-labelledby="travel-heading">
        <div className="form-section__heading">
          <span>03</span>
          <div>
            <h2 id="travel-heading">Your travel preferences</h2>
            <p>We’ll only surface alternatives that you choose here.</p>
          </div>
        </div>
        <div className="form-grid form-grid--two">
          <SelectFieldComponent
            id="cabin"
            label="Cabin"
            options={cabins.map((cabin) => ({ name: cabin, value: cabin }))}
            value={draft.cabin}
            onChange={(event) => updateField('cabin', event.target.value as Cabin)}
          />
          <FieldError field="seats" errors={errors}>
            <TextFieldComponent
              id="seats"
              type="number"
              min={1}
              max={9}
              label="Number of seats"
              value={String(draft.seats)}
              hasError={Boolean(errors.seats)}
              aria-describedby={describedBy('seats')}
              onChange={(event) => updateField('seats', Number(event.target.value))}
            />
          </FieldError>
          <SelectFieldComponent
            id="date-window"
            label="Date flexibility"
            options={[0, 1, 3, 7].map((days) => ({
              name: days === 0 ? 'Exact dates only' : `Within ${days} day${days === 1 ? '' : 's'}`,
              value: String(days),
            }))}
            value={String(draft.flexibility.dateWindowDays)}
            onChange={(event) => updateFlexibility('dateWindowDays', Number(event.target.value))}
          />
        </div>
        <div className="checkbox-stack">
          <CheckboxComponent
            id="nearby-airports"
            label="Include nearby airports"
            caption="For example, Heathrow and Gatwick when a route allows it."
            checked={draft.flexibility.nearbyAirports}
            onChange={(event) => updateFlexibility('nearbyAirports', event.target.checked)}
          />
          <CheckboxComponent
            id="alternative-cabin"
            label="Consider the next cabin down"
            checked={draft.flexibility.alternativeCabin}
            onChange={(event) => updateFlexibility('alternativeCabin', event.target.checked)}
          />
          <CheckboxComponent
            id="split-seats"
            label="Tell me if only some seats are available"
            checked={draft.flexibility.splitSeats}
            onChange={(event) => updateFlexibility('splitSeats', event.target.checked)}
          />
          {draft.journeyType === 'return' ? (
            <CheckboxComponent
              id="outbound-only"
              label="Tell me if only the outbound is available"
              checked={draft.flexibility.outboundOnly}
              onChange={(event) => updateFlexibility('outboundOnly', event.target.checked)}
            />
          ) : null}
        </div>
      </section>

      <section className="form-section" aria-labelledby="notifications-heading">
        <div className="form-section__heading">
          <span>04</span>
          <div>
            <h2 id="notifications-heading">How should we tell you?</h2>
            <p>Service messages are only used for this alert. Marketing remains your choice.</p>
          </div>
        </div>
        <fieldset
          className="checkbox-stack"
          aria-describedby={describedBy('notifications')}
        >
          <legend>Service notifications</legend>
          <CheckboxComponent
            id="notify-email"
            label="Email notification"
            checked={draft.notifications.email}
            onChange={(event) => updateNotification('email', event.target.checked)}
          />
          <CheckboxComponent
            id="notify-push"
            label="Push notification"
            checked={draft.notifications.push}
            onChange={(event) => updateNotification('push', event.target.checked)}
          />
          {errors.notifications ? (
            <p id="notifications-error" className="field-error">{errors.notifications}</p>
          ) : null}
        </fieldset>
        <div className="marketing-consent">
          <CheckboxComponent
            id="marketing-consent"
            label="Marketing offers"
            caption="Send me relevant Flying Club news and personalised offers. Optional."
            checked={draft.marketingConsent}
            onChange={(event) => updateField('marketingConsent', event.target.checked)}
          />
        </div>
      </section>

      <div className="form-actions">
        <ButtonComponent
          type="submit"
          text={submitLabel}
          priority={ButtonPriority.Primary}
          colour={ButtonColour.Brand}
          disabled={isSubmitting}
        />
        <a href="/">Cancel and return to alerts</a>
        {isSubmitting ? <AppLoader label={`Saving ${submitLabel.toLowerCase()}`} testId="tailfin-loader-alert-form" /> : null}
      </div>
    </form>
  )
}

interface FieldErrorProps {
  field: AlertDraftField
  errors: AlertDraftErrors
  children: React.ReactNode
}

function FieldError({ field, errors, children }: FieldErrorProps) {
  return (
    <div className="field-wrapper">
      {children}
      {errors[field] ? <p id={`${String(field)}-error`} className="field-error">{errors[field]}</p> : null}
    </div>
  )
}

function normalizeDraft(draft: AlertDraft): AlertDraft {
  if (draft.journeyType === 'return') return draft
  return { ...draft, returnStart: undefined, returnEnd: undefined }
}

export function createDefaultAlertDraft(): AlertDraft {
  return {
    origin: '',
    destination: '',
    journeyType: 'return',
    outboundStart: '',
    outboundEnd: '',
    returnStart: '',
    returnEnd: '',
    cabin: 'Economy',
    seats: 1,
    flexibility: {
      dateWindowDays: 3,
      nearbyAirports: false,
      alternativeCabin: false,
      splitSeats: false,
      outboundOnly: false,
    },
    notifications: { email: true, push: false },
    marketingConsent: false,
  }
}
