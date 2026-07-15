import { createSeedState } from '../domain/seed'
import type {
  AlertDraft,
  Booking,
  BookingDraft,
  Cabin,
  MatchResult,
  MatchType,
  RewardAlert,
  RewardWatchRepository,
  RewardWatchState,
} from '../domain/types'

const STORAGE_KEY = 'reward-seat-watch:v1'
const DEFAULT_DELAY_MS = 280

interface RepositoryOptions {
  delayMs?: number
}

export function createRewardWatchRepository(
  storage: Storage,
  options: RepositoryOptions = {},
): RewardWatchRepository {
  const delayMs = options.delayMs ?? DEFAULT_DELAY_MS
  const listeners = new Set<() => void>()
  let state = loadState(storage)
  let mutationQueue: Promise<unknown> = Promise.resolve()

  function persist() {
    storage.setItem(STORAGE_KEY, JSON.stringify(state))
  }

  function notify() {
    listeners.forEach((listener) => listener())
  }

  function wait() {
    return delayMs > 0
      ? new Promise<void>((resolve) => window.setTimeout(resolve, delayMs))
      : Promise.resolve()
  }

  function mutate<T>(operation: (draft: RewardWatchState) => T): Promise<T> {
    const result = mutationQueue.then(async () => {
      await wait()
      const draft = clone(state)
      const value = operation(draft)
      state = draft
      persist()
      notify()
      return clone(value)
    })

    mutationQueue = result.then(
      () => undefined,
      () => undefined,
    )

    return result
  }

  return {
    async getSnapshot() {
      await wait()
      return clone(state)
    },

    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },

    createAlert(draft) {
      return mutate((nextState) => {
        const timestamp = nextTimestamp(nextState)
        const alert: RewardAlert = {
          ...clone(draft),
          id: nextRecordId(nextState, 'alert'),
          memberId: nextState.currentMemberId,
          status: 'Watching',
          createdAt: timestamp,
          updatedAt: timestamp,
        }
        nextState.alerts.push(alert)
        syncCurrentMember(nextState, draft)
        return alert
      })
    },

    updateAlert(id, draft) {
      return mutate((nextState) => {
        const index = nextState.alerts.findIndex((alert) => alert.id === id)
        if (index < 0) throw new Error(`Alert ${id} not found`)

        const current = nextState.alerts[index]
        const alert: RewardAlert = {
          ...clone(draft),
          id: current.id,
          memberId: current.memberId,
          status: current.status,
          createdAt: current.createdAt,
          updatedAt: nextTimestamp(nextState),
        }
        nextState.alerts[index] = alert
        if (alert.memberId === nextState.currentMemberId) {
          syncCurrentMember(nextState, draft)
        }
        return alert
      })
    },

    cancelAlert(id) {
      return mutate((nextState) => {
        const alert = requireAlert(nextState, id)
        alert.status = 'Cancelled'
        alert.updatedAt = nextTimestamp(nextState)
        return alert
      })
    },

    deleteAlert(id) {
      return mutate((nextState) => {
        requireAlert(nextState, id)
        nextState.alerts = nextState.alerts.filter((alert) => alert.id !== id)
        nextState.matches = nextState.matches.filter((match) => match.alertId !== id)
        nextState.notifications = nextState.notifications.filter(
          (notification) => notification.alertId !== id,
        )
        nextState.bookings = nextState.bookings.filter(
          (booking) => booking.alertId !== id,
        )
      })
    },

    simulateMatch(id, type) {
      return mutate((nextState) => {
        const alert = requireAlert(nextState, id)
        if (!isEligible(alert, type)) {
          throw new Error(`${type} match is not eligible for this alert`)
        }

        const timestamp = nextTimestamp(nextState)
        const inventoryEvent = createInventoryEvent(nextState, alert, type, timestamp)
        const match = {
          id: nextRecordId(nextState, 'match'),
          alertId: alert.id,
          inventoryEventId: inventoryEvent.id,
          type,
          rationale: matchRationale(type),
          matchedSeats: inventoryEvent.seatCount,
          createdAt: timestamp,
        }
        const channels = (
          [
            alert.notifications.email ? 'email' : undefined,
            alert.notifications.push ? 'push' : undefined,
          ] as const
        ).filter((channel) => channel !== undefined)
        const notification = {
          id: nextRecordId(nextState, 'notification'),
          memberId: alert.memberId,
          alertId: alert.id,
          matchId: match.id,
          channels: [...channels],
          deliveryState: 'delivered' as const,
          deepLink: createDeepLink(alert, inventoryEvent),
          createdAt: timestamp,
        }

        nextState.inventoryEvents.push(inventoryEvent)
        nextState.matches.push(match)
        nextState.notifications.push(notification)
        alert.status = 'Match found'
        alert.updatedAt = timestamp

        return { alert, inventoryEvent, match, notification }
      })
    },

    completeBooking(notificationId, draft) {
      return mutate((nextState) => {
        const notification = nextState.notifications.find(
          ({ id }) => id === notificationId,
        )
        if (!notification) throw new Error(`Notification ${notificationId} not found`)

        const existing = nextState.bookings.find(
          ({ alertId }) => alertId === notification.alertId,
        )
        if (existing) return existing

        const alert = requireAlert(nextState, notification.alertId)
        const match = nextState.matches.find(({ id }) => id === notification.matchId)
        if (!match) throw new Error(`Match ${notification.matchId} not found`)

        const booking: Booking = {
          ...clone(draft),
          id: nextRecordId(nextState, 'booking'),
          alertId: alert.id,
          inventoryEventId: match.inventoryEventId,
          partySize: alert.seats,
          createdAt: nextTimestamp(nextState),
        }
        nextState.bookings.push(booking)
        alert.status = 'Booked'
        alert.updatedAt = booking.createdAt
        return booking
      })
    },

    reset() {
      return mutate((nextState) => {
        Object.assign(nextState, createSeedState())
      })
    },
  }
}

function loadState(storage: Storage): RewardWatchState {
  const stored = storage.getItem(STORAGE_KEY)
  if (stored) {
    try {
      const parsed = JSON.parse(stored) as RewardWatchState
      if (parsed.version === 1) return clone(parsed)
    } catch {
      // Invalid prototype data is safely replaced by the deterministic seed.
    }
  }

  const seed = createSeedState()
  storage.setItem(STORAGE_KEY, JSON.stringify(seed))
  return seed
}

function syncCurrentMember(state: RewardWatchState, draft: AlertDraft) {
  const member = state.members.find(({ id }) => id === state.currentMemberId)
  if (!member) return
  member.notificationPreferences = clone(draft.notifications)
  member.marketingConsent = draft.marketingConsent
}

function requireAlert(state: RewardWatchState, id: string) {
  const alert = state.alerts.find((candidate) => candidate.id === id)
  if (!alert) throw new Error(`Alert ${id} not found`)
  return alert
}

function nextRecordId(state: RewardWatchState, prefix: string) {
  const id = `${prefix}-${state.nextId}`
  state.nextId += 1
  return id
}

function nextTimestamp(state: RewardWatchState) {
  return new Date(
    Date.parse(`${state.today}T12:00:00.000Z`) + state.nextId * 1_000,
  ).toISOString()
}

function isEligible(alert: RewardAlert, type: MatchType) {
  switch (type) {
    case 'exact':
      return true
    case 'nearby-date':
      return alert.flexibility.dateWindowDays > 0
    case 'nearby-airport':
      return alert.flexibility.nearbyAirports
    case 'alternative-cabin':
      return alert.flexibility.alternativeCabin && alert.cabin !== 'Economy'
    case 'split-seat':
      return alert.flexibility.splitSeats && alert.seats > 1
    case 'outbound-only':
      return alert.flexibility.outboundOnly && alert.journeyType === 'return'
  }
}

function createInventoryEvent(
  state: RewardWatchState,
  alert: RewardAlert,
  type: MatchType,
  timestamp: string,
) {
  const route = getMatchedRoute(state, alert, type)
  const outboundDate =
    type === 'nearby-date' ? addDays(alert.outboundStart, 1) : alert.outboundStart
  const cabin = type === 'alternative-cabin' ? lowerCabin(alert.cabin) : alert.cabin
  const seatCount = type === 'split-seat' ? Math.max(1, alert.seats - 1) : alert.seats

  return {
    id: nextRecordId(state, 'inventory'),
    ...route,
    outboundDate,
    returnDate: type === 'outbound-only' ? undefined : alert.returnStart,
    cabin,
    seatCount,
    pointsPrice: pointsPrice(cabin),
    taxes: cabin === 'Upper Class' ? 610 : cabin === 'Premium' ? 410 : 280,
    availableAt: timestamp,
  }
}

function getMatchedRoute(
  state: RewardWatchState,
  alert: RewardAlert,
  type: MatchType,
) {
  if (type !== 'nearby-airport') {
    return { origin: alert.origin, destination: alert.destination }
  }

  const destination = state.airports.find(
    ({ code }) => code === alert.destination,
  )
  const nearby = state.airports.find(
    ({ code, nearbyGroup }) =>
      code !== alert.destination && nearbyGroup === destination?.nearbyGroup,
  )
  return {
    origin: alert.origin,
    destination: nearby?.code ?? alert.destination,
  }
}

function lowerCabin(cabin: Cabin): Cabin {
  if (cabin === 'Upper Class') return 'Premium'
  return 'Economy'
}

function pointsPrice(cabin: Cabin) {
  if (cabin === 'Upper Class') return 135_000
  if (cabin === 'Premium') return 85_000
  return 35_000
}

function addDays(value: string, days: number) {
  const date = new Date(`${value}T00:00:00.000Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

function matchRationale(type: MatchType) {
  const rationales: Record<MatchType, string> = {
    exact: 'Reward seats match every requested detail.',
    'nearby-date': 'Reward seats are available within the selected date window.',
    'nearby-airport': 'Reward seats are available from a selected nearby airport.',
    'alternative-cabin': 'Reward seats are available in the next lower cabin.',
    'split-seat': 'Part of the requested party can travel on these reward seats.',
    'outbound-only': 'The requested outbound reward seats are available now.',
  }
  return rationales[type]
}

function createDeepLink(
  alert: RewardAlert,
  inventory: MatchResult['inventoryEvent'],
) {
  const params = new URLSearchParams({
    alertId: alert.id,
    origin: inventory.origin,
    destination: inventory.destination,
    outbound: inventory.outboundDate,
    cabin: inventory.cabin,
    seats: String(inventory.seatCount),
  })
  if (inventory.returnDate) params.set('return', inventory.returnDate)
  return `/book?${params.toString()}`
}

function clone<T>(value: T): T {
  return structuredClone(value)
}
