import type { AlertDraft } from './types'
import { isValidIsoDate } from './stateSchema'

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

  const hasValidOutboundDate = isValidIsoDate(draft.outboundDate)
  if (!draft.outboundDate) {
    errors.outboundDate = 'Choose an outbound date.'
  } else if (!hasValidOutboundDate) {
    errors.outboundDate = 'Choose a valid outbound date.'
  } else if (draft.outboundDate < today) {
    errors.outboundDate = 'Outbound travel cannot be in the past.'
  }

  if (draft.journeyType === 'return') {
    if (!draft.returnDate) {
      errors.returnDate = 'Choose a return date.'
    } else if (!isValidIsoDate(draft.returnDate)) {
      errors.returnDate = 'Choose a valid return date.'
    } else if (hasValidOutboundDate && draft.returnDate < draft.outboundDate) {
      errors.returnDate = 'Return travel must be on or after outbound travel.'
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
