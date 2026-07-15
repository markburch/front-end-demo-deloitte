import { describe, expect, it } from 'vitest'

import { createSeedState } from './seed'
import {
  selectCabinMix,
  selectCrmSegments,
  selectDemandByMonth,
  selectDemandRows,
  selectOverview,
  selectPartySizeDistribution,
  selectRoutePressure,
  selectTopRoutes,
} from './selectors'

describe('business selectors', () => {
  it('calculates the specified overview formulas from current records', () => {
    const seed = createSeedState()

    expect(selectOverview(seed)).toEqual({
      totalAlerts: 20,
      activeAlerts: 11,
      fulfilledAlerts: 6,
      expiredAlerts: 3,
      bookings: 3,
      conversionRate: 3 / 20,
      revenue: 1_713,
    })
  })

  it('derives watched routes, cabins, travel months, and party sizes', () => {
    const seed = createSeedState()

    expect(selectTopRoutes(seed)[0]).toMatchObject({ route: expect.any(String) })
    expect(selectTopRoutes(seed).reduce((sum, item) => sum + item.alerts, 0)).toBe(
      seed.alerts.length,
    )
    expect(selectCabinMix(seed).reduce((sum, item) => sum + item.alerts, 0)).toBe(
      seed.alerts.length,
    )
    expect(selectDemandByMonth(seed).map(({ month }) => month)).toEqual(
      expect.arrayContaining(['2026-08', '2026-09', '2026-10', '2026-11', '2026-12', '2027-01']),
    )
    expect(
      selectPartySizeDistribution(seed).find(({ partySize }) => partySize === 4),
    ).toMatchObject({ alerts: expect.any(Number), requestedSeats: expect.any(Number) })
  })

  it('calculates route pressure and filters demand rows by route and cabin', () => {
    const seed = createSeedState()
    const pressure = selectRoutePressure(seed)
    const filtered = selectDemandRows(seed, { route: 'LHR-JFK', cabin: 'Premium' })

    expect(pressure[0]).toEqual({
      route: 'LHR-MCO',
      cabin: 'Economy',
      month: '2026-12',
      requestedSeats: 5,
      availableSeats: 0,
      pressureRatio: 5,
    })
    expect(filtered).toEqual([
      {
        route: 'LHR-JFK',
        cabin: 'Premium',
        month: '2026-10',
        requestedSeats: 2,
        availableSeats: 0,
        pressureRatio: 2,
      },
    ])
  })

  it('returns five useful CRM segments with consent-safe addressable audiences', () => {
    const seed = createSeedState()
    const segments = selectCrmSegments(seed)

    expect(segments.map(({ id }) => id)).toEqual([
      'families-orlando',
      'premium-intenders',
      'school-holiday-planners',
      'repeat-non-bookers',
      'low-points-high-intent',
    ])
    expect(segments.every(({ totalMembers }) => totalMembers > 0)).toBe(true)
    expect(segments.some(({ excludedCount }) => excludedCount > 0)).toBe(true)
    expect(
      segments.every(({ addressableMemberIds }) =>
        addressableMemberIds.every(
          (id) => seed.members.find((member) => member.id === id)?.marketingConsent,
        ),
      ),
    ).toBe(true)
  })

  it('removes a member from opportunity segments once their only active alert is booked', () => {
    const seed = createSeedState()
    const before = selectCrmSegments(seed).find(({ id }) => id === 'premium-intenders')!
    seed.alerts.find(({ id }) => id === 'alert-watch-6')!.status = 'Booked'
    const after = selectCrmSegments(seed).find(({ id }) => id === 'premium-intenders')!

    expect(before.memberIds).toContain('member-low-points')
    expect(after.memberIds).not.toContain('member-low-points')
  })
})
