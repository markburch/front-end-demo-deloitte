import { beforeEach, describe, expect, it, vi } from 'vitest'

import { createSeedState } from '../domain/seed'
import type { AlertDraft, BookingDraft, RewardWatchState } from '../domain/types'
import { createMemoryStorage } from '../test/memoryStorage'
import { createRewardWatchRepository } from './rewardWatchRepository'

const validDraft: AlertDraft = {
  origin: 'LHR',
  destination: 'JFK',
  journeyType: 'return',
  outboundDate: '2026-10-10',
  returnDate: '2026-10-17',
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
    expect(storage.getItem('red-seat-alert:v1')).not.toBeNull()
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

  it('enforces alert lifecycle transitions', async () => {
    const repository = createRewardWatchRepository(storage, { delayMs: 0 })
    const created = await repository.createAlert(validDraft)
    const matched = await repository.simulateMatch(created.id, 'exact')

    await expect(repository.simulateMatch(created.id, 'exact')).rejects.toThrow(
      'Watching',
    )
    await expect(repository.updateAlert(created.id, validDraft)).rejects.toThrow(
      'Watching',
    )

    const cancelled = await repository.cancelAlert(created.id)
    expect(cancelled.status).toBe('Cancelled')
    await expect(repository.cancelAlert(created.id)).rejects.toThrow('active')
    await expect(
      repository.completeBooking(matched.notification.id, bookingDraft),
    ).rejects.toThrow('Match found')
    await expect(repository.cancelAlert('alert-booked-1')).rejects.toThrow('active')
    await expect(repository.cancelAlert('alert-expired-1')).rejects.toThrow('active')
  })

  it('rejects invalid drafts at the persistence boundary', async () => {
    const repository = createRewardWatchRepository(storage, { delayMs: 0 })
    const created = await repository.createAlert(validDraft)
    const invalid = {
      ...validDraft,
      seats: 0,
      notifications: { email: false, push: false },
    }

    await expect(repository.createAlert(invalid)).rejects.toThrow('valid alert')
    await expect(repository.updateAlert(created.id, invalid)).rejects.toThrow(
      'valid alert',
    )
    await expect(
      repository.createAlert({ ...validDraft, outboundDate: '2026-99-99' }),
    ).rejects.toThrow('valid alert')
    await expect(
      repository.updateAlert(created.id, { ...validDraft, returnDate: 'not-a-date' }),
    ).rejects.toThrow('valid alert')
  })

  it('advances deterministic timestamps for mutations without new records', async () => {
    const repository = createRewardWatchRepository(storage, { delayMs: 0 })
    const created = await repository.createAlert(validDraft)
    const first = await repository.updateAlert(created.id, { ...validDraft, seats: 3 })
    const second = await repository.updateAlert(created.id, { ...validDraft, seats: 4 })

    expect(Date.parse(second.updatedAt)).toBeGreaterThan(Date.parse(first.updatedAt))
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

  it('keeps memory and subscribers unchanged when persistence fails', async () => {
    const repository = createRewardWatchRepository(storage, { delayMs: 0 })
    const before = await repository.getSnapshot()
    const subscriber = vi.fn()
    repository.subscribe(subscriber)
    vi.spyOn(storage, 'setItem').mockImplementation(() => {
      throw new Error('Storage unavailable')
    })

    await expect(repository.createAlert(validDraft)).rejects.toThrow(
      'Storage unavailable',
    )

    expect(await repository.getSnapshot()).toEqual(before)
    expect(subscriber).not.toHaveBeenCalled()
  })

  it('replaces structurally invalid versioned storage with the seed', async () => {
    storage.setItem(
      'red-seat-alert:v1',
      JSON.stringify({ version: 1, alerts: [] }),
    )

    const repository = createRewardWatchRepository(storage, { delayMs: 0 })

    expect(await repository.getSnapshot()).toEqual(createSeedState())
    expect(JSON.parse(storage.getItem('red-seat-alert:v1') ?? '{}')).toEqual(
      createSeedState(),
    )
  })

  it('replaces malformed JSON and persists the deterministic seed', async () => {
    storage.setItem('red-seat-alert:v1', '{not valid json')

    const repository = createRewardWatchRepository(storage, { delayMs: 0 })

    expect(await repository.getSnapshot()).toEqual(createSeedState())
    expect(JSON.parse(storage.getItem('red-seat-alert:v1') ?? '{}')).toEqual(
      createSeedState(),
    )
  })

  it('replaces legacy range-date records with the deterministic seed', async () => {
    const legacy = structuredClone(createSeedState()) as unknown as {
      alerts: Array<Record<string, unknown>>
    }
    legacy.alerts[0] = {
      ...legacy.alerts[0],
      outboundStart: '2099-01-01',
      outboundEnd: '2099-01-03',
      returnStart: '2099-01-08',
      returnEnd: '2099-01-10',
    }
    storage.setItem('red-seat-alert:v1', JSON.stringify(legacy))

    const repository = createRewardWatchRepository(storage, { delayMs: 0 })

    expect(await repository.getSnapshot()).toEqual(createSeedState())
  })

  it.each([
    ['calendar date', (state: RewardWatchState) => {
      state.alerts[0].outboundDate = '2026-02-31'
    }],
    ['timestamp', (state: RewardWatchState) => {
      state.inventoryEvents[0].availableAt = 'not-a-timestamp'
    }],
  ])('replaces stored state with an invalid %s', async (_label, corrupt) => {
    const corrupted = createSeedState()
    corrupt(corrupted)
    storage.setItem('red-seat-alert:v1', JSON.stringify(corrupted))

    const repository = createRewardWatchRepository(storage, { delayMs: 0 })

    expect(await repository.getSnapshot()).toEqual(createSeedState())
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
    expect(matched.notification.deepLink).toContain(
      `notificationId=${matched.notification.id}`,
    )
    expect(matched.notification.deepLink).toContain('return=2026-10-17')
  })

  it('uses canonical scenario eligibility and normalized nearby inventory', async () => {
    const repository = createRewardWatchRepository(storage, { delayMs: 0 })
    const noNearbyOption = await repository.createAlert({
      ...validDraft,
      origin: 'MAN',
      destination: 'LAX',
      flexibility: { ...validDraft.flexibility, nearbyAirports: true },
    })
    const nearbyOriginOption = await repository.createAlert({
      ...validDraft,
      destination: 'LAX',
      flexibility: { ...validDraft.flexibility, nearbyAirports: true },
    })

    await expect(
      repository.simulateMatch(noNearbyOption.id, 'nearby-airport'),
    ).rejects.toThrow('not eligible')
    const matched = await repository.simulateMatch(
      nearbyOriginOption.id,
      'nearby-airport',
    )

    expect(matched.inventoryEvent).toMatchObject({ origin: 'LGW', destination: 'LAX' })
    expect(matched.match.rationale).toMatch(/nearby-airport group/i)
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

  it('ignores the old product key and seeds the new key without migration', async () => {
    const oldState = createSeedState()
    oldState.alerts = []
    storage.setItem('reward-seat-watch:v1', JSON.stringify(oldState))

    const repository = createRewardWatchRepository(storage, { delayMs: 0 })

    expect(await repository.getSnapshot()).toEqual(createSeedState())
    expect(JSON.parse(storage.getItem('red-seat-alert:v1') ?? '{}')).toEqual(
      createSeedState(),
    )
    expect(JSON.parse(storage.getItem('reward-seat-watch:v1') ?? '{}')).toEqual(
      oldState,
    )
  })

  it('seeds complete booking deep links for return alerts', () => {
    const seed = createSeedState()

    expect(
      seed.notifications.every(
        ({ id, deepLink }) =>
          deepLink.includes(`notificationId=${id}`) && deepLink.includes('return='),
      ),
    ).toBe(true)
  })
})
