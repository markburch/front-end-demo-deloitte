import { describe, expect, it } from 'vitest'

import { createSeedState } from './seed'
import type { MatchType, RewardAlert } from './types'
import { getMatchScenarios } from './matching'

const state = createSeedState()
const baseAlert: RewardAlert = {
  ...state.alerts[0],
  journeyType: 'return',
  cabin: 'Upper Class',
  seats: 3,
  flexibility: {
    dateWindowDays: 0,
    nearbyAirports: false,
    alternativeCabin: false,
    splitSeats: false,
    outboundOnly: false,
  },
}

const alternatives: Array<{
  type: Exclude<MatchType, 'exact'>
  preference: RegExp
  alert: RewardAlert
}> = [
  {
    type: 'nearby-date',
    preference: /date flexibility/i,
    alert: {
      ...baseAlert,
      flexibility: { ...baseAlert.flexibility, dateWindowDays: 3 },
    },
  },
  {
    type: 'nearby-airport',
    preference: /nearby airports/i,
    alert: {
      ...baseAlert,
      flexibility: { ...baseAlert.flexibility, nearbyAirports: true },
    },
  },
  {
    type: 'alternative-cabin',
    preference: /alternative cabin/i,
    alert: {
      ...baseAlert,
      flexibility: { ...baseAlert.flexibility, alternativeCabin: true },
    },
  },
  {
    type: 'split-seat',
    preference: /split seats/i,
    alert: {
      ...baseAlert,
      flexibility: { ...baseAlert.flexibility, splitSeats: true },
    },
  },
  {
    type: 'outbound-only',
    preference: /outbound-only/i,
    alert: {
      ...baseAlert,
      flexibility: { ...baseAlert.flexibility, outboundOnly: true },
    },
  },
]

describe('getMatchScenarios', () => {
  it('returns six ordered scenarios with exact matching always eligible', () => {
    const scenarios = getMatchScenarios(baseAlert, state.airports)

    expect(scenarios.map(({ type }) => type)).toEqual([
      'exact',
      'nearby-date',
      'nearby-airport',
      'alternative-cabin',
      'split-seat',
      'outbound-only',
    ])
    expect(scenarios[0]).toMatchObject({
      eligible: true,
      inventory: {
        origin: baseAlert.origin,
        destination: baseAlert.destination,
        outboundDate: baseAlert.outboundDate,
        returnDate: baseAlert.returnDate,
        cabin: baseAlert.cabin,
        seats: baseAlert.seats,
      },
    })
  })

  it.each(alternatives)(
    'gates $type matching behind its preference',
    ({ type, preference, alert }) => {
      const disabled = getMatchScenarios(baseAlert, state.airports).find(
        (scenario) => scenario.type === type,
      )
      const enabled = getMatchScenarios(alert, state.airports).find(
        (scenario) => scenario.type === type,
      )

      expect(disabled).toMatchObject({ eligible: false })
      expect(disabled?.rationale).toMatch(preference)
      expect(enabled).toMatchObject({ eligible: true })
    },
  )

  it('normalizes each alternative to the allowed inventory change', () => {
    const flexible: RewardAlert = {
      ...baseAlert,
      flexibility: {
        dateWindowDays: 3,
        nearbyAirports: true,
        alternativeCabin: true,
        splitSeats: true,
        outboundOnly: true,
      },
    }
    const byType = Object.fromEntries(
      getMatchScenarios(flexible, state.airports).map((scenario) => [
        scenario.type,
        scenario,
      ]),
    )

    expect(byType['nearby-date'].inventory.outboundDate).toBe('2026-10-11')
    expect(byType['nearby-date'].inventory.returnDate).toBe(baseAlert.returnDate)
    expect(byType['nearby-airport'].inventory.destination).toBe('EWR')
    expect(byType['alternative-cabin'].inventory.cabin).toBe('Premium')
    expect(byType['split-seat'].inventory.seats).toBe(2)
    expect(byType['outbound-only'].inventory.returnDate).toBeUndefined()
  })

  it('rejects nearby-airport and cabin alternatives without a valid normalized option', () => {
    const noNearbyGroup = {
      ...baseAlert,
      origin: 'MAN',
      destination: 'LAX',
      flexibility: { ...baseAlert.flexibility, nearbyAirports: true },
    }
    const economy = {
      ...baseAlert,
      cabin: 'Economy' as const,
      flexibility: { ...baseAlert.flexibility, alternativeCabin: true },
    }

    expect(
      getMatchScenarios(noNearbyGroup, state.airports).find(
        ({ type }) => type === 'nearby-airport',
      ),
    ).toMatchObject({ eligible: false, rationale: expect.stringMatching(/group/i) })
    expect(
      getMatchScenarios(economy, state.airports).find(
        ({ type }) => type === 'alternative-cabin',
      ),
    ).toMatchObject({
      eligible: false,
      rationale: expect.stringMatching(/next lower cabin/i),
    })
  })
})
