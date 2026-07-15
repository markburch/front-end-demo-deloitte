import { describe, expect, it } from 'vitest'

import type { AlertDraft } from './types'
import { validateAlertDraft } from './validation'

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
    dateWindowDays: 3,
    nearbyAirports: true,
    alternativeCabin: true,
    splitSeats: false,
    outboundOnly: true,
  },
  notifications: { email: true, push: false },
  marketingConsent: false,
}

describe('validateAlertDraft', () => {
  it('accepts valid return and one-way alerts without requiring marketing consent', () => {
    expect(validateAlertDraft(validDraft, '2026-07-15')).toEqual({})
    expect(
      validateAlertDraft(
        {
          ...validDraft,
          journeyType: 'one-way',
          returnStart: undefined,
          returnEnd: undefined,
          marketingConsent: false,
        },
        '2026-07-15',
      ),
    ).toEqual({})
  })

  it.each([
    ['identical airports', { destination: 'LHR' }, 'destination'],
    ['past outbound travel', { outboundStart: '2026-07-14' }, 'outboundStart'],
    ['reversed outbound window', { outboundEnd: '2026-10-09' }, 'outboundEnd'],
    ['return before outbound travel', { returnStart: '2026-10-11' }, 'returnStart'],
    ['reversed return window', { returnEnd: '2026-10-16' }, 'returnEnd'],
    ['no seats', { seats: 0 }, 'seats'],
    ['too many seats', { seats: 10 }, 'seats'],
  ] as const)('returns a field error for %s', (_name, change, field) => {
    const errors = validateAlertDraft({ ...validDraft, ...change }, '2026-07-15')

    expect(errors[field]).toEqual(expect.any(String))
  })

  it('requires at least one service notification channel', () => {
    const errors = validateAlertDraft(
      {
        ...validDraft,
        notifications: { email: false, push: false },
        marketingConsent: false,
      },
      '2026-07-15',
    )

    expect(errors.notifications).toMatch(/email or push/i)
    expect(errors.marketingConsent).toBeUndefined()
  })
})
