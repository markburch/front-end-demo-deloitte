import { beforeEach, describe, expect, it, vi } from 'vitest'

import { createSeedState } from '../domain/seed'
import type { AlertDraft, BookingDraft } from '../domain/types'
import { createMemoryStorage } from '../test/memoryStorage'
import { createRewardWatchRepository } from './rewardWatchRepository'

const validDraft: AlertDraft = {
  origin: 'LHR',
  destination: 'JFK',
  journeyType: 'return',
  outboundStart: '2026-10-10',
  outboundEnd: '2026-10-12',
  returnStart: '2026-10-17',
  returnEnd: '2026-10-19',
  cabin: 'Premium',
  seats: 2,
  flexibility: {
    dateWindowDays: 0,
    nearbyAirports: false,
    alternativeCabin: false,
    splitSeats: false,
    outboundOnly: false,
  },
  notifications: {
    email: true,
    push: true,
  },
  marketingConsent: false,
}

const bookingDraft: BookingDraft = {
  pointsSpent: 85_000,
  taxes: 320,
  fees: 45,
  ancillaryRevenue: 90,
}

describe('rewardWatchRepository', () => {
  let storage: Storage

  beforeEach(() => {
    storage = createMemoryStorage()
  })

  it('initializes deterministic versioned seed data and returns clones', async () => {
    const repository = createRewardWatchRepository(storage, { delayMs: 0 })

    const snapshot = await repository.getSnapshot()
    expect(snapshot).toEqual(createSeedState())
    expect(snapshot.version).toBe(1)
    expect(snapshot.members).toHaveLength(10)
    expect(snapshot.alerts.length).toBeGreaterThanOrEqual(18)

    snapshot.alerts.length = 0
    expect((await repository.getSnapshot()).alerts.length).toBeGreaterThanOrEqual(18)
    expect(storage.getItem('reward-seat-watch:v1')).not.toBeNull()
  })

  it('persists create, update, and cancel mutations for new repository instances', async () => {
    const repository = createRewardWatchRepository(storage, { delayMs: 0 })

    const created = await repository.createAlert(validDraft)
    expect(created.status).toBe('Watching')

    const updated = await repository.updateAlert(created.id, {
      ...validDraft,
      seats: 4,
    })
    expect(updated.seats).toBe(4)

    const cancelled = await repository.cancelAlert(created.id)
    expect(cancelled.status).toBe('Cancelled')

    const reloaded = createRewardWatchRepository(storage, { delayMs: 0 })
    expect(
      (await reloaded.getSnapshot()).alerts.find(({ id }) => id === created.id),
    ).toMatchObject({ seats: 4, status: 'Cancelled' })
  })

  it('notifies subscribers after persisted mutations', async () => {
    const repository = createRewardWatchRepository(storage, { delayMs: 0 })
    const subscriber = vi.fn()
    const unsubscribe = repository.subscribe(subscriber)

    await repository.createAlert(validDraft)
    expect(subscriber).toHaveBeenCalledTimes(1)

    unsubscribe()
    await repository.createAlert(validDraft)
    expect(subscriber).toHaveBeenCalledTimes(1)
  })

  it('rejects ineligible alternatives and creates linked exact-match records', async () => {
    const repository = createRewardWatchRepository(storage, { delayMs: 0 })
    const created = await repository.createAlert(validDraft)

    await expect(
      repository.simulateMatch(created.id, 'nearby-date'),
    ).rejects.toThrow('not eligible')

    const matched = await repository.simulateMatch(created.id, 'exact')
    expect(matched.alert.status).toBe('Match found')
    expect(matched.match.alertId).toBe(created.id)
    expect(matched.match.inventoryEventId).toBe(matched.inventoryEvent.id)
    expect(matched.notification.alertId).toBe(created.id)
    expect(matched.notification.matchId).toBe(matched.match.id)
    expect(matched.notification.deepLink).toContain('origin=LHR')
  })

  it('completes a matched alert once and keeps booking conversion idempotent', async () => {
    const repository = createRewardWatchRepository(storage, { delayMs: 0 })
    const created = await repository.createAlert(validDraft)
    const matched = await repository.simulateMatch(created.id, 'exact')

    const booking = await repository.completeBooking(
      matched.notification.id,
      bookingDraft,
    )
    const repeated = await repository.completeBooking(
      matched.notification.id,
      bookingDraft,
    )
    const snapshot = await repository.getSnapshot()

    expect(repeated.id).toBe(booking.id)
    expect(booking.alertId).toBe(created.id)
    expect(snapshot.alerts.find(({ id }) => id === created.id)?.status).toBe(
      'Booked',
    )
    expect(snapshot.bookings.filter(({ alertId }) => alertId === created.id)).toHaveLength(
      1,
    )
  })

  it('permanently deletes an alert and its linked matches and notifications', async () => {
    const repository = createRewardWatchRepository(storage, { delayMs: 0 })

    await repository.deleteAlert('alert-match-found-1')
    const snapshot = await repository.getSnapshot()

    expect(snapshot.alerts.some(({ id }) => id === 'alert-match-found-1')).toBe(
      false,
    )
    expect(
      snapshot.matches.some(({ alertId }) => alertId === 'alert-match-found-1'),
    ).toBe(false)
    expect(
      snapshot.notifications.some(
        ({ alertId }) => alertId === 'alert-match-found-1',
      ),
    ).toBe(false)
  })

  it('restores the complete deterministic seed', async () => {
    const repository = createRewardWatchRepository(storage, { delayMs: 0 })
    await repository.createAlert(validDraft)

    await repository.reset()

    expect(await repository.getSnapshot()).toEqual(createSeedState())
  })
})
