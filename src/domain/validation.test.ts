import { describe, expect, it } from 'vitest'

import type { AlertDraft } from './types'
import { validateAlertDraft } from './validation'

const validDraft: AlertDraft = {
  origin: 'LHR',
  destination: 'JFK',
  journeyType: 'return',
  outboundDate: '2026-10-10',
  returnDate: '2026-10-17',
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
          returnDate: undefined,
          marketingConsent: false,
        },
        '2026-07-15',
      ),
    ).toEqual({})
  })

  it('allows travel today and a same-day return', () => {
    expect(
      validateAlertDraft(
        { ...validDraft, outboundDate: '2026-07-15', returnDate: '2026-07-15' },
        '2026-07-15',
      ),
    ).toEqual({})
  })

  it.each([
    ['identical airports', { destination: 'LHR' }, 'destination'],
    ['invalid outbound date', { outboundDate: '2026-99-99' }, 'outboundDate'],
    ['invalid return date', { returnDate: 'not-a-date' }, 'returnDate'],
    ['past outbound travel', { outboundDate: '2026-07-14' }, 'outboundDate'],
    ['return before outbound travel', { returnDate: '2026-10-09' }, 'returnDate'],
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
