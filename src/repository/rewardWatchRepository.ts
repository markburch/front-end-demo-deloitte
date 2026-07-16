import { createSeedState } from '../domain/seed'
import {
  getMatchScenarios,
  type MatchScenarioInventory,
} from '../domain/matching'
import { parseRewardWatchState } from '../domain/stateSchema'
import { validateAlertDraft } from '../domain/validation'
import type {
  AlertDraft,
  Booking,
  BookingDraft,
  Cabin,
  MatchResult,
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

  function persist(nextState: RewardWatchState) {
    storage.setItem(STORAGE_KEY, JSON.stringify(nextState))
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
      persist(draft)
      state = draft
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
        assertValidDraft(draft, nextState.today)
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
        assertAlertStatus(current, ['Watching'], 'update')
        assertValidDraft(draft, nextState.today)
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
        assertAlertStatus(alert, ['Watching', 'Match found'], 'cancel an active')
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
        assertAlertStatus(alert, ['Watching'], 'simulate a match for')
        const scenario = getMatchScenarios(alert, nextState.airports).find(
          (candidate) => candidate.type === type,
        )
        if (!scenario?.eligible) {
          throw new Error(`${type} match is not eligible for this alert`)
        }

        const timestamp = nextTimestamp(nextState)
        const inventoryEvent = createInventoryEvent(
          nextState,
          scenario.inventory,
          timestamp,
        )
        const match = {
          id: nextRecordId(nextState, 'match'),
          alertId: alert.id,
          inventoryEventId: inventoryEvent.id,
          type,
          rationale: scenario.rationale,
          matchedSeats: inventoryEvent.seatCount,
          createdAt: timestamp,
        }
        const channels = (
          [
            alert.notifications.email ? 'email' : undefined,
            alert.notifications.push ? 'push' : undefined,
          ] as const
        ).filter((channel) => channel !== undefined)
        const notificationId = nextRecordId(nextState, 'notification')
        const notification = {
          id: notificationId,
          memberId: alert.memberId,
          alertId: alert.id,
          matchId: match.id,
          channels: [...channels],
          deliveryState: 'delivered' as const,
          deepLink: createDeepLink(alert, inventoryEvent, notificationId),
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
        assertAlertStatus(alert, ['Match found'], 'complete a booking for')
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
      const parsed = parseRewardWatchState(JSON.parse(stored))
      if (parsed) return clone(parsed)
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

function assertValidDraft(draft: AlertDraft, today: string) {
  const errors = validateAlertDraft(draft, today)
  if (Object.keys(errors).length > 0) {
    throw new Error('Please provide a valid alert before saving.')
  }
}

function assertAlertStatus(
  alert: RewardAlert,
  allowedStatuses: RewardAlert['status'][],
  action: string,
) {
  if (!allowedStatuses.includes(alert.status)) {
    throw new Error(
      `Alert must be ${allowedStatuses.join(' or ')} to ${action} it.`,
    )
  }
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
  const sequence = state.nextId
  state.nextId += 1
  return new Date(
    Date.parse(`${state.today}T12:00:00.000Z`) + sequence * 1_000,
  ).toISOString()
}

function createInventoryEvent(
  state: RewardWatchState,
  inventory: MatchScenarioInventory,
  timestamp: string,
) {
  return {
    id: nextRecordId(state, 'inventory'),
    origin: inventory.origin,
    destination: inventory.destination,
    outboundDate: inventory.outboundDate,
    returnDate: inventory.returnDate,
    cabin: inventory.cabin,
    seatCount: inventory.seats,
    pointsPrice: pointsPrice(inventory.cabin),
    taxes: taxesForCabin(inventory.cabin),
    availableAt: timestamp,
  }
}

function pointsPrice(cabin: Cabin) {
  if (cabin === 'Upper Class') return 135_000
  if (cabin === 'Premium') return 85_000
  return 35_000
}

function taxesForCabin(cabin: Cabin) {
  if (cabin === 'Upper Class') return 610
  if (cabin === 'Premium') return 410
  return 280
}


function createDeepLink(
  alert: RewardAlert,
  inventory: MatchResult['inventoryEvent'],
  notificationId: string,
) {
  const params = new URLSearchParams({
    notificationId,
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
