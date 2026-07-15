import type { Cabin, Member, RewardAlert, RewardWatchState } from './types'

export interface OverviewMetrics {
  totalAlerts: number
  activeAlerts: number
  fulfilledAlerts: number
  expiredAlerts: number
  bookings: number
  conversionRate: number
  revenue: number
}

export interface RouteCount {
  route: string
  alerts: number
  requestedSeats: number
}

export interface CabinCount {
  cabin: Cabin
  alerts: number
  requestedSeats: number
}

export interface MonthDemand {
  month: string
  alerts: number
  requestedSeats: number
}

export interface PartySizeDemand {
  partySize: number
  alerts: number
  requestedSeats: number
}

export interface DemandRow {
  route: string
  cabin: Cabin
  month: string
  requestedSeats: number
  availableSeats: number
  pressureRatio: number
}

export interface DemandFilters {
  route?: string
  cabin?: Cabin
  month?: string
}

export interface CrmSegment {
  id: string
  label: string
  description: string
  offerType: string
  memberIds: string[]
  addressableMemberIds: string[]
  totalMembers: number
  excludedCount: number
  projectedValue: number
}

export function selectOverview(state: RewardWatchState): OverviewMetrics {
  const totalAlerts = state.alerts.length
  return {
    totalAlerts,
    activeAlerts: state.alerts.filter(({ status }) =>
      ['Watching', 'Match found'].includes(status),
    ).length,
    fulfilledAlerts: state.alerts.filter(({ status }) =>
      ['Match found', 'Booked'].includes(status),
    ).length,
    expiredAlerts: state.alerts.filter(({ status }) => status === 'Expired').length,
    bookings: state.bookings.length,
    conversionRate: totalAlerts === 0 ? 0 : state.bookings.length / totalAlerts,
    revenue: state.bookings.reduce(
      (sum, booking) =>
        sum + booking.taxes + booking.fees + booking.ancillaryRevenue,
      0,
    ),
  }
}

export function selectTopRoutes(state: RewardWatchState): RouteCount[] {
  return aggregateAlerts(state.alerts, (alert) => routeOf(alert)).map(
    ({ key, alerts, requestedSeats }) => ({ route: key, alerts, requestedSeats }),
  )
}

export function selectCabinMix(state: RewardWatchState): CabinCount[] {
  return aggregateAlerts(state.alerts, (alert) => alert.cabin).map(
    ({ key, alerts, requestedSeats }) => ({
      cabin: key as Cabin,
      alerts,
      requestedSeats,
    }),
  )
}

export function selectDemandByMonth(state: RewardWatchState): MonthDemand[] {
  return aggregateAlerts(state.alerts, (alert) => alert.outboundStart.slice(0, 7))
    .map(({ key, alerts, requestedSeats }) => ({
      month: key,
      alerts,
      requestedSeats,
    }))
    .sort((left, right) => left.month.localeCompare(right.month))
}

export function selectPartySizeDistribution(
  state: RewardWatchState,
): PartySizeDemand[] {
  return aggregateAlerts(state.alerts, (alert) => String(alert.seats))
    .map(({ key, alerts, requestedSeats }) => ({
      partySize: Number(key),
      alerts,
      requestedSeats,
    }))
    .sort((left, right) => left.partySize - right.partySize)
}

export function selectRoutePressure(state: RewardWatchState): DemandRow[] {
  const activeAlerts = state.alerts.filter(({ status }) =>
    ['Watching', 'Match found'].includes(status),
  )
  const demand = new Map<string, number>()
  const inventory = new Map<string, number>()

  for (const alert of activeAlerts) {
    const key = demandKey(routeOf(alert), alert.cabin, alert.outboundStart.slice(0, 7))
    demand.set(key, (demand.get(key) ?? 0) + alert.seats)
  }
  for (const event of state.inventoryEvents) {
    const key = demandKey(
      `${event.origin}-${event.destination}`,
      event.cabin,
      event.outboundDate.slice(0, 7),
    )
    inventory.set(key, (inventory.get(key) ?? 0) + event.seatCount)
  }

  return [...demand.entries()]
    .map(([key, requestedSeats]) => {
      const [route, cabin, month] = key.split('|') as [string, Cabin, string]
      const availableSeats = inventory.get(key) ?? 0
      return {
        route,
        cabin,
        month,
        requestedSeats,
        availableSeats,
        pressureRatio:
          availableSeats === 0 ? requestedSeats : requestedSeats / availableSeats,
      }
    })
    .sort(
      (left, right) =>
        right.pressureRatio - left.pressureRatio ||
        right.requestedSeats - left.requestedSeats,
    )
}

export function selectDemandRows(
  state: RewardWatchState,
  filters: DemandFilters = {},
): DemandRow[] {
  return selectRoutePressure(state).filter(
    (row) =>
      (!filters.route || row.route === filters.route) &&
      (!filters.cabin || row.cabin === filters.cabin) &&
      (!filters.month || row.month === filters.month),
  )
}

export function selectCrmSegments(state: RewardWatchState): CrmSegment[] {
  const activeMemberAlerts = new Map<string, RewardAlert[]>()
  for (const alert of state.alerts) {
    if (!['Watching', 'Match found'].includes(alert.status)) continue
    const alerts = activeMemberAlerts.get(alert.memberId) ?? []
    alerts.push(alert)
    activeMemberAlerts.set(alert.memberId, alerts)
  }

  const segment = (
    id: string,
    label: string,
    description: string,
    offerType: string,
    projectedValuePerMember: number,
    predicate: (member: Member, alerts: RewardAlert[]) => boolean,
  ) => {
    const members = state.members.filter((member) =>
      predicate(member, activeMemberAlerts.get(member.id) ?? []),
    )
    const addressable = members.filter(({ marketingConsent }) => marketingConsent)
    return {
      id,
      label,
      description,
      offerType,
      memberIds: members.map(({ id: memberId }) => memberId),
      addressableMemberIds: addressable.map(({ id: memberId }) => memberId),
      totalMembers: members.length,
      excludedCount: members.length - addressable.length,
      projectedValue: addressable.length * projectedValuePerMember,
    }
  }

  return [
    segment(
      'families-orlando',
      'Families watching Orlando',
      'Family groups with active Orlando reward searches.',
      'Family holiday extras',
      180,
      (member, alerts) =>
        member.typicalPartySize >= 3 && alerts.some(({ destination }) => destination === 'MCO'),
    ),
    segment(
      'premium-intenders',
      'Premium cabin intenders',
      'Members actively watching Premium or Upper Class.',
      'Cabin upgrade preview',
      240,
      (_member, alerts) =>
        alerts.some(({ cabin }) => cabin === 'Premium' || cabin === 'Upper Class'),
    ),
    segment(
      'school-holiday-planners',
      'School-holiday planners',
      'Families whose active searches align with school travel.',
      'School holiday bundle',
      160,
      (member, alerts) => member.schoolHolidayTraveller && alerts.length > 0,
    ),
    segment(
      'repeat-non-bookers',
      'Repeat non-bookers',
      'Members who repeatedly watch without completing a booking.',
      'Reward booking support',
      120,
      (member, alerts) => member.repeatNonBooker && alerts.length > 0,
    ),
    segment(
      'low-points-high-intent',
      'High intent, low points',
      'Active high-intent members with fewer than 100,000 points.',
      'Points booster',
      95,
      (member, alerts) => member.highIntent && member.pointsBalance < 100_000 && alerts.length > 0,
    ),
  ]
}

function routeOf(alert: RewardAlert) {
  return `${alert.origin}-${alert.destination}`
}

function demandKey(route: string, cabin: Cabin, month: string) {
  return `${route}|${cabin}|${month}`
}

function aggregateAlerts(alerts: RewardAlert[], keyOf: (alert: RewardAlert) => string) {
  const values = new Map<string, { alerts: number; requestedSeats: number }>()
  for (const alert of alerts) {
    const key = keyOf(alert)
    const value = values.get(key) ?? { alerts: 0, requestedSeats: 0 }
    value.alerts += 1
    value.requestedSeats += alert.seats
    values.set(key, value)
  }
  return [...values.entries()]
    .map(([key, value]) => ({ key, ...value }))
    .sort(
      (left, right) =>
        right.alerts - left.alerts ||
        right.requestedSeats - left.requestedSeats ||
        left.key.localeCompare(right.key),
    )
}
