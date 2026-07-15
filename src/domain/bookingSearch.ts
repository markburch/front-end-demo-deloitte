import type { Cabin } from './types'

export interface BookingSearch {
  notificationId: string
  alertId: string
  origin: string
  destination: string
  outbound: string
  return?: string
  cabin: Cabin
  seats: number
}

export function parseBookingSearch(
  source: URLSearchParams | Record<string, unknown>,
): BookingSearch {
  return {
    notificationId: stringValue(getValue(source, 'notificationId')),
    alertId: stringValue(getValue(source, 'alertId')),
    origin: stringValue(getValue(source, 'origin')),
    destination: stringValue(getValue(source, 'destination')),
    outbound: stringValue(getValue(source, 'outbound')),
    return: stringValue(getValue(source, 'return')) || undefined,
    cabin: cabinValue(getValue(source, 'cabin')),
    seats: Number(getValue(source, 'seats')),
  }
}

function getValue(source: URLSearchParams | Record<string, unknown>, key: string) {
  return source instanceof URLSearchParams ? source.get(key) : source[key]
}

function stringValue(value: unknown) {
  return typeof value === 'string' ? value : ''
}

function cabinValue(value: unknown): Cabin {
  if (value === 'Premium' || value === 'Upper Class') return value
  return 'Economy'
}
