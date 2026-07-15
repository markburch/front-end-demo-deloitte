import type { Airport, Cabin, MatchType, RewardAlert } from './types'

export interface MatchScenarioInventory {
  origin: string
  destination: string
  outboundDate: string
  returnDate?: string
  cabin: Cabin
  seats: number
}

export interface MatchScenario {
  type: MatchType
  label: string
  eligible: boolean
  rationale: string
  inventory: MatchScenarioInventory
}

const labels: Record<MatchType, string> = {
  exact: 'Exact match',
  'nearby-date': 'Nearby date',
  'nearby-airport': 'Nearby airport',
  'alternative-cabin': 'Alternative cabin',
  'split-seat': 'Split seats',
  'outbound-only': 'Outbound only',
}

export function getMatchScenarios(
  alert: RewardAlert,
  airports: Airport[],
): MatchScenario[] {
  const exact = inventoryFromAlert(alert)
  const nearbyRoute = findNearbyRoute(alert, airports)
  const lowerCabin = getLowerCabin(alert.cabin)
  const nearbyAirportEligible =
    alert.flexibility.nearbyAirports && nearbyRoute !== undefined
  const alternativeCabinEligible =
    alert.flexibility.alternativeCabin && lowerCabin !== undefined
  const splitSeatEligible = alert.flexibility.splitSeats && alert.seats > 1
  const outboundOnlyEligible =
    alert.flexibility.outboundOnly && alert.journeyType === 'return'

  return [
    scenario('exact', true, 'Matches every requested detail.', exact),
    scenario(
      'nearby-date',
      alert.flexibility.dateWindowDays > 0,
      alert.flexibility.dateWindowDays > 0
        ? `Within your ${alert.flexibility.dateWindowDays}-day date flexibility.`
        : 'Enable date flexibility to use this option.',
      { ...exact, outboundDate: addDays(alert.outboundStart, 1) },
    ),
    scenario(
      'nearby-airport',
      nearbyAirportEligible,
      nearbyAirportRationale(alert, nearbyRoute),
      { ...exact, ...(nearbyRoute ?? {}) },
    ),
    scenario(
      'alternative-cabin',
      alternativeCabinEligible,
      alternativeCabinRationale(alert, lowerCabin),
      { ...exact, cabin: lowerCabin ?? alert.cabin },
    ),
    scenario(
      'split-seat',
      splitSeatEligible,
      splitSeatRationale(alert),
      { ...exact, seats: Math.max(1, alert.seats - 1) },
    ),
    scenario(
      'outbound-only',
      outboundOnlyEligible,
      outboundOnlyRationale(alert),
      { ...exact, returnDate: undefined },
    ),
  ]
}

function nearbyAirportRationale(
  alert: RewardAlert,
  route: Partial<Pick<MatchScenarioInventory, 'origin' | 'destination'>> | undefined,
) {
  if (!alert.flexibility.nearbyAirports) {
    return 'Enable nearby airports to use this option.'
  }
  if (!route) return 'No airport in the same nearby-airport group is available.'
  return 'Uses an airport in the same nearby-airport group.'
}

function alternativeCabinRationale(
  alert: RewardAlert,
  cabin: Cabin | undefined,
) {
  if (!alert.flexibility.alternativeCabin) {
    return 'Enable an alternative cabin to use this option.'
  }
  if (!cabin) return 'There is no next lower cabin for this search.'
  return 'Uses the next lower cabin.'
}

function splitSeatRationale(alert: RewardAlert) {
  if (!alert.flexibility.splitSeats) return 'Enable split seats to use this option.'
  if (alert.seats <= 1) return 'Split seats require a party of at least two.'
  return 'Offers part of the requested party now.'
}

function outboundOnlyRationale(alert: RewardAlert) {
  if (!alert.flexibility.outboundOnly) {
    return 'Enable outbound-only matching to use this option.'
  }
  if (alert.journeyType !== 'return') {
    return 'Outbound-only matching requires a return journey.'
  }
  return 'Offers the outbound journey while the return remains watched.'
}

function scenario(
  type: MatchType,
  eligible: boolean,
  rationale: string,
  inventory: MatchScenarioInventory,
): MatchScenario {
  return { type, label: labels[type], eligible, rationale, inventory }
}

function inventoryFromAlert(alert: RewardAlert): MatchScenarioInventory {
  return {
    origin: alert.origin,
    destination: alert.destination,
    outboundDate: alert.outboundStart,
    returnDate: alert.returnStart,
    cabin: alert.cabin,
    seats: alert.seats,
  }
}

function findNearbyRoute(alert: RewardAlert, airports: Airport[]) {
  const destination = findNearbyAirport(alert.destination, airports)
  if (destination) return { destination: destination.code }

  const origin = findNearbyAirport(alert.origin, airports)
  if (origin) return { origin: origin.code }

  return undefined
}

function findNearbyAirport(code: string, airports: Airport[]) {
  const selected = airports.find((airport) => airport.code === code)
  if (!selected?.nearbyGroup) return undefined
  return airports.find(
    (airport) =>
      airport.code !== selected.code && airport.nearbyGroup === selected.nearbyGroup,
  )
}

function getLowerCabin(cabin: Cabin): Cabin | undefined {
  if (cabin === 'Upper Class') return 'Premium'
  if (cabin === 'Premium') return 'Economy'
  return undefined
}

function addDays(value: string, days: number) {
  const date = new Date(`${value}T00:00:00.000Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}
