import { z } from 'zod'

import type { RewardWatchState } from './types'

const cabinSchema = z.enum(['Economy', 'Premium', 'Upper Class'])
const isoDateSchema = z.string().refine(isValidIsoDate, 'Invalid ISO date')
const isoTimestampSchema = z.string().datetime({ offset: true })
const notificationPreferencesSchema = z
  .object({ email: z.boolean(), push: z.boolean() })
  .strict()

const memberSchema = z
  .object({
    id: z.string(),
    firstName: z.string(),
    lastName: z.string(),
    email: z.string(),
    tier: z.enum(['Red', 'Silver', 'Gold']),
    pointsBalance: z.number().finite(),
    notificationPreferences: notificationPreferencesSchema,
    marketingConsent: z.boolean(),
    typicalPartySize: z.number().int(),
    preferredCabin: cabinSchema,
    schoolHolidayTraveller: z.boolean(),
    repeatNonBooker: z.boolean(),
    priorBookingCount: z.number().int(),
    highIntent: z.boolean(),
  })
  .strict()

const airportSchema = z
  .object({
    code: z.string(),
    city: z.string(),
    name: z.string(),
    country: z.string(),
    nearbyGroup: z.string().optional(),
  })
  .strict()

const alertSchema = z
  .object({
    id: z.string(),
    memberId: z.string(),
    origin: z.string(),
    destination: z.string(),
    journeyType: z.enum(['one-way', 'return']),
    outboundStart: isoDateSchema,
    outboundEnd: isoDateSchema,
    returnStart: isoDateSchema.optional(),
    returnEnd: isoDateSchema.optional(),
    cabin: cabinSchema,
    seats: z.number().int(),
    flexibility: z
      .object({
        dateWindowDays: z.number().int(),
        nearbyAirports: z.boolean(),
        alternativeCabin: z.boolean(),
        splitSeats: z.boolean(),
        outboundOnly: z.boolean(),
      })
      .strict(),
    notifications: notificationPreferencesSchema,
    marketingConsent: z.boolean(),
    status: z.enum([
      'Watching',
      'Match found',
      'Expired',
      'Cancelled',
      'Booked',
    ]),
    createdAt: isoTimestampSchema,
    updatedAt: isoTimestampSchema,
  })
  .strict()

const inventoryEventSchema = z
  .object({
    id: z.string(),
    origin: z.string(),
    destination: z.string(),
    outboundDate: isoDateSchema,
    returnDate: isoDateSchema.optional(),
    cabin: cabinSchema,
    seatCount: z.number().int(),
    pointsPrice: z.number().finite(),
    taxes: z.number().finite(),
    availableAt: isoTimestampSchema,
  })
  .strict()

const matchSchema = z
  .object({
    id: z.string(),
    alertId: z.string(),
    inventoryEventId: z.string(),
    type: z.enum([
      'exact',
      'nearby-date',
      'nearby-airport',
      'alternative-cabin',
      'split-seat',
      'outbound-only',
    ]),
    rationale: z.string(),
    matchedSeats: z.number().int(),
    createdAt: isoTimestampSchema,
  })
  .strict()

const notificationSchema = z
  .object({
    id: z.string(),
    memberId: z.string(),
    alertId: z.string(),
    matchId: z.string(),
    channels: z.array(z.enum(['email', 'push'])),
    deliveryState: z.enum(['delivered', 'read']),
    deepLink: z.string(),
    createdAt: isoTimestampSchema,
  })
  .strict()

const bookingSchema = z
  .object({
    id: z.string(),
    alertId: z.string(),
    inventoryEventId: z.string(),
    partySize: z.number().int(),
    pointsSpent: z.number().finite(),
    taxes: z.number().finite(),
    fees: z.number().finite(),
    ancillaryRevenue: z.number().finite(),
    createdAt: isoTimestampSchema,
  })
  .strict()

const rewardWatchStateSchema = z
  .object({
    version: z.literal(1),
    nextId: z.number().int(),
    today: isoDateSchema,
    currentMemberId: z.string(),
    members: z.array(memberSchema),
    airports: z.array(airportSchema),
    alerts: z.array(alertSchema),
    inventoryEvents: z.array(inventoryEventSchema),
    matches: z.array(matchSchema),
    notifications: z.array(notificationSchema),
    bookings: z.array(bookingSchema),
  })
  .strict()

export function parseRewardWatchState(value: unknown): RewardWatchState | null {
  const result = rewardWatchStateSchema.safeParse(value)
  return result.success ? result.data : null
}

function isValidIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false

  const date = new Date(`${value}T00:00:00.000Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
}
