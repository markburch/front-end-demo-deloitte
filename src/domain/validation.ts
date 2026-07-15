import type { AlertDraft } from './types'

export type AlertDraftField =
  | keyof AlertDraft
  | 'notifications'

export type AlertDraftErrors = Partial<Record<AlertDraftField, string>>

export function validateAlertDraft(
  draft: AlertDraft,
  today: string,
): AlertDraftErrors {
  const errors: AlertDraftErrors = {}

  if (!draft.origin) errors.origin = 'Choose an origin airport.'
  if (!draft.destination) errors.destination = 'Choose a destination airport.'
  if (draft.origin && draft.origin === draft.destination) {
    errors.destination = 'Origin and destination airports must be different.'
  }

  if (!draft.outboundStart) {
    errors.outboundStart = 'Choose an outbound start date.'
  } else if (draft.outboundStart < today) {
    errors.outboundStart = 'Outbound travel cannot be in the past.'
  }
  if (!draft.outboundEnd) {
    errors.outboundEnd = 'Choose an outbound end date.'
  } else if (draft.outboundStart && draft.outboundEnd < draft.outboundStart) {
    errors.outboundEnd = 'Outbound end date must be on or after the start date.'
  }

  if (draft.journeyType === 'return') {
    if (!draft.returnStart) {
      errors.returnStart = 'Choose a return start date.'
    } else if (draft.outboundEnd && draft.returnStart < draft.outboundEnd) {
      errors.returnStart = 'Return travel must be after outbound travel.'
    }
    if (!draft.returnEnd) {
      errors.returnEnd = 'Choose a return end date.'
    } else if (draft.returnStart && draft.returnEnd < draft.returnStart) {
      errors.returnEnd = 'Return end date must be on or after the start date.'
    }
  }

  if (!Number.isInteger(draft.seats) || draft.seats < 1 || draft.seats > 9) {
    errors.seats = 'Choose between 1 and 9 seats.'
  }
  if (!draft.notifications.email && !draft.notifications.push) {
    errors.notifications = 'Choose email or push notifications.'
  }

  return errors
}
