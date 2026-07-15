import type {
  AlertStatus,
  Airport,
  Booking,
  Cabin,
  InventoryEvent,
  Member,
  Notification,
  RewardAlert,
  RewardWatchState,
} from './types'

export const DEMO_TODAY = '2026-07-15'

const airports: Airport[] = [
  { code: 'LHR', city: 'London', name: 'Heathrow', country: 'United Kingdom', nearbyGroup: 'LON' },
  { code: 'LGW', city: 'London', name: 'Gatwick', country: 'United Kingdom', nearbyGroup: 'LON' },
  { code: 'MAN', city: 'Manchester', name: 'Manchester', country: 'United Kingdom' },
  { code: 'JFK', city: 'New York', name: 'John F. Kennedy', country: 'United States', nearbyGroup: 'NYC' },
  { code: 'EWR', city: 'Newark', name: 'Newark Liberty', country: 'United States', nearbyGroup: 'NYC' },
  { code: 'MCO', city: 'Orlando', name: 'Orlando International', country: 'United States', nearbyGroup: 'FLA' },
  { code: 'MIA', city: 'Miami', name: 'Miami International', country: 'United States', nearbyGroup: 'FLA' },
  { code: 'LAX', city: 'Los Angeles', name: 'Los Angeles International', country: 'United States' },
  { code: 'SFO', city: 'San Francisco', name: 'San Francisco International', country: 'United States' },
  { code: 'BGI', city: 'Bridgetown', name: 'Grantley Adams', country: 'Barbados' },
  { code: 'UVF', city: 'Vieux Fort', name: 'Hewanorra International', country: 'Saint Lucia' },
]

const members: Member[] = [
  member('member-current', 'Amelia', 'Hart', 'Gold', 184_500, true, 2, 'Premium', false, false, 3, true),
  member('member-family', 'Priya', 'Shah', 'Silver', 96_000, true, 4, 'Economy', true, true, 0, true),
  member('member-family-optout', 'Daniel', 'Morgan', 'Red', 72_500, false, 5, 'Economy', true, true, 0, true),
  member('member-upper-intent', 'Sofia', 'Reed', 'Gold', 245_000, true, 2, 'Upper Class', false, false, 4, true),
  member('member-premium-optout', 'Oliver', 'Grant', 'Silver', 112_000, false, 2, 'Premium', false, true, 0, true),
  member('member-solo-booker', 'Maya', 'Evans', 'Red', 54_000, true, 1, 'Economy', false, false, 2, false),
  member('member-low-points', 'Noah', 'Clarke', 'Red', 18_500, true, 2, 'Upper Class', false, true, 0, true),
  member('member-caribbean', 'Isla', 'Bennett', 'Silver', 138_000, true, 3, 'Premium', true, false, 1, true),
  member('member-prior-optout', 'Ethan', 'Cole', 'Gold', 310_000, false, 2, 'Upper Class', false, false, 6, false),
  member('member-repeat', 'Grace', 'Taylor', 'Red', 41_000, true, 4, 'Economy', true, true, 0, true),
]

function member(
  id: string,
  firstName: string,
  lastName: string,
  tier: Member['tier'],
  pointsBalance: number,
  marketingConsent: boolean,
  typicalPartySize: number,
  preferredCabin: Cabin,
  schoolHolidayTraveller: boolean,
  repeatNonBooker: boolean,
  priorBookingCount: number,
  highIntent: boolean,
): Member {
  return {
    id,
    firstName,
    lastName,
    email: `${firstName.toLowerCase()}.${lastName.toLowerCase()}@example.com`,
    tier,
    pointsBalance,
    notificationPreferences: { email: true, push: id !== 'member-prior-optout' },
    marketingConsent,
    typicalPartySize,
    preferredCabin,
    schoolHolidayTraveller,
    repeatNonBooker,
    priorBookingCount,
    highIntent,
  }
}

const alertData: Array<
  [string, string, string, string, string, Cabin, number, AlertStatus, string]
> = [
  ['alert-watch-1', 'member-current', 'LHR', 'JFK', '2026-10-10', 'Premium', 2, 'Watching', '2026-07-01'],
  ['alert-match-found-1', 'member-current', 'LHR', 'BGI', '2026-12-18', 'Upper Class', 2, 'Match found', '2026-06-24'],
  ['alert-booked-1', 'member-current', 'LHR', 'LAX', '2026-09-08', 'Premium', 2, 'Booked', '2026-05-20'],
  ['alert-cancelled-1', 'member-current', 'MAN', 'JFK', '2026-08-14', 'Economy', 2, 'Cancelled', '2026-05-12'],
  ['alert-watch-2', 'member-family', 'LGW', 'MCO', '2026-08-03', 'Economy', 4, 'Watching', '2026-06-30'],
  ['alert-expired-1', 'member-family', 'LHR', 'MIA', '2026-06-01', 'Economy', 4, 'Expired', '2026-03-10'],
  ['alert-watch-3', 'member-family-optout', 'LHR', 'MCO', '2026-12-20', 'Economy', 5, 'Watching', '2026-06-12'],
  ['alert-cancelled-2', 'member-family-optout', 'LGW', 'JFK', '2026-10-24', 'Economy', 5, 'Cancelled', '2026-05-18'],
  ['alert-match-found-2', 'member-upper-intent', 'LHR', 'SFO', '2026-11-05', 'Upper Class', 2, 'Match found', '2026-06-22'],
  ['alert-booked-2', 'member-upper-intent', 'LHR', 'JFK', '2026-08-21', 'Upper Class', 2, 'Booked', '2026-04-19'],
  ['alert-watch-4', 'member-premium-optout', 'MAN', 'MCO', '2026-09-26', 'Premium', 2, 'Watching', '2026-06-29'],
  ['alert-expired-2', 'member-premium-optout', 'LHR', 'BGI', '2026-05-17', 'Premium', 2, 'Expired', '2026-02-02'],
  ['alert-watch-5', 'member-solo-booker', 'LHR', 'JFK', '2027-01-14', 'Economy', 1, 'Watching', '2026-07-03'],
  ['alert-booked-3', 'member-solo-booker', 'LHR', 'MIA', '2026-11-12', 'Economy', 1, 'Booked', '2026-05-09'],
  ['alert-watch-6', 'member-low-points', 'LHR', 'LAX', '2026-10-02', 'Upper Class', 2, 'Watching', '2026-07-06'],
  ['alert-cancelled-3', 'member-low-points', 'LHR', 'SFO', '2026-09-04', 'Upper Class', 2, 'Cancelled', '2026-05-15'],
  ['alert-match-found-3', 'member-caribbean', 'LHR', 'UVF', '2026-12-27', 'Premium', 3, 'Match found', '2026-07-02'],
  ['alert-watch-7', 'member-prior-optout', 'LHR', 'JFK', '2026-11-18', 'Upper Class', 2, 'Watching', '2026-06-26'],
  ['alert-watch-8', 'member-repeat', 'LGW', 'MCO', '2027-01-03', 'Economy', 4, 'Watching', '2026-07-04'],
  ['alert-expired-3', 'member-repeat', 'LHR', 'BGI', '2026-04-06', 'Economy', 4, 'Expired', '2026-01-11'],
]

const alerts: RewardAlert[] = alertData.map(
  ([id, memberId, origin, destination, outboundStart, cabin, seats, status, created]) => ({
    id,
    memberId,
    origin,
    destination,
    journeyType: 'return',
    outboundStart,
    outboundEnd: outboundStart,
    returnStart: addDays(outboundStart, 7),
    returnEnd: addDays(outboundStart, 9),
    cabin,
    seats,
    flexibility: {
      dateWindowDays: status === 'Watching' ? 3 : 0,
      nearbyAirports: status === 'Watching',
      alternativeCabin: cabin !== 'Economy',
      splitSeats: seats > 2,
      outboundOnly: true,
    },
    notifications: { email: true, push: memberId !== 'member-prior-optout' },
    marketingConsent: members.find(({ id: memberIdValue }) => memberIdValue === memberId)?.marketingConsent ?? false,
    status,
    createdAt: `${created}T09:00:00.000Z`,
    updatedAt: `${created}T09:00:00.000Z`,
  }),
)

function addDays(value: string, days: number) {
  const date = new Date(`${value}T00:00:00.000Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

const matchedAlertIds = [
  'alert-match-found-1',
  'alert-match-found-2',
  'alert-match-found-3',
  'alert-booked-1',
  'alert-booked-2',
  'alert-booked-3',
]

const inventoryEvents: InventoryEvent[] = matchedAlertIds.map((alertId, index) => {
  const alert = alerts.find(({ id }) => id === alertId)!
  return {
    id: `inventory-${index + 1}`,
    origin: alert.origin,
    destination: alert.destination,
    outboundDate: alert.outboundStart,
    returnDate: alert.returnStart,
    cabin: alert.cabin,
    seatCount: alert.seats,
    pointsPrice: [115_000, 135_000, 88_000, 85_000, 145_000, 35_000][index],
    taxes: [410, 520, 365, 320, 610, 280][index],
    availableAt: `2026-07-${String(index + 2).padStart(2, '0')}T10:00:00.000Z`,
  }
})

const matches = matchedAlertIds.map((alertId, index) => ({
  id: `match-${index + 1}`,
  alertId,
  inventoryEventId: `inventory-${index + 1}`,
  type: 'exact' as const,
  rationale: 'Reward seats match every requested detail.',
  matchedSeats: alerts.find(({ id }) => id === alertId)!.seats,
  createdAt: `2026-07-${String(index + 2).padStart(2, '0')}T10:00:00.000Z`,
}))

const notifications: Notification[] = matchedAlertIds.map((alertId, index) => {
  const alert = alerts.find(({ id }) => id === alertId)!
  return {
    id: `notification-${index + 1}`,
    memberId: alert.memberId,
    alertId,
    matchId: `match-${index + 1}`,
    channels: alert.notifications.push ? ['email', 'push'] : ['email'],
    deliveryState: 'delivered',
    deepLink: `/book?notificationId=notification-${index + 1}&alertId=${alert.id}&origin=${alert.origin}&destination=${alert.destination}&outbound=${alert.outboundStart}&return=${alert.returnStart}&cabin=${encodeURIComponent(alert.cabin)}&seats=${alert.seats}`,
    createdAt: `2026-07-${String(index + 2).padStart(2, '0')}T10:01:00.000Z`,
  }
})

const bookings: Booking[] = [
  booking('booking-1', 'alert-booked-1', 'inventory-4', 2, 85_000, 320, 45, 90, '2026-07-08'),
  booking('booking-2', 'alert-booked-2', 'inventory-5', 2, 145_000, 610, 65, 220, '2026-07-09'),
  booking('booking-3', 'alert-booked-3', 'inventory-6', 1, 35_000, 280, 35, 48, '2026-07-10'),
]

function booking(
  id: string,
  alertId: string,
  inventoryEventId: string,
  partySize: number,
  pointsSpent: number,
  taxes: number,
  fees: number,
  ancillaryRevenue: number,
  createdAt: string,
): Booking {
  return {
    id,
    alertId,
    inventoryEventId,
    partySize,
    pointsSpent,
    taxes,
    fees,
    ancillaryRevenue,
    createdAt: `${createdAt}T12:00:00.000Z`,
  }
}

export function createSeedState(): RewardWatchState {
  return structuredClone({
    version: 1,
    nextId: 100,
    today: DEMO_TODAY,
    currentMemberId: 'member-current',
    members,
    airports,
    alerts,
    inventoryEvents,
    matches,
    notifications,
    bookings,
  })
}
