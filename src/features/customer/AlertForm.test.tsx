import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'

import { createSeedState } from '../../domain/seed'
import type { AlertDraft } from '../../domain/types'
import { AlertForm } from './AlertForm'

const validDraft: AlertDraft = {
  origin: 'LHR',
  destination: 'JFK',
  journeyType: 'return',
  outboundDate: '2026-10-10',
  returnDate: '2026-10-18',
  cabin: 'Premium',
  seats: 2,
  flexibility: {
    dateWindowDays: 3,
    nearbyAirports: true,
    alternativeCabin: false,
    splitSeats: false,
    outboundOnly: false,
  },
  notifications: { email: true, push: false },
  marketingConsent: false,
}

describe('AlertForm', () => {
  test('shows conditional journey fields and preserves values after accessible validation', () => {
    render(
      <AlertForm
        airports={createSeedState().airports}
        initialDraft={{ ...validDraft, origin: '', destination: '', outboundDate: '' }}
        today="2026-07-15"
        submitLabel="Create alert"
        onSubmit={vi.fn()}
      />,
    )

    expect(screen.getByLabelText(/return journey/i)).toBeChecked()
    expect(screen.getByLabelText(/^return date$/i)).toBeInTheDocument()
    expect(screen.queryByLabelText(/outbound end/i)).not.toBeInTheDocument()
    expect(screen.queryByLabelText(/return end/i)).not.toBeInTheDocument()

    fireEvent.change(screen.getByLabelText(/origin airport/i), { target: { value: 'LHR' } })
    fireEvent.click(screen.getByRole('button', { name: /create alert/i }))

    const summary = screen.getByRole('alert')
    expect(summary).toHaveFocus()
    expect(summary).toHaveTextContent(/check the highlighted fields/i)
    expect(screen.getByLabelText(/origin airport/i)).toHaveValue('LHR')
    expect(screen.getByLabelText(/destination airport/i)).toHaveAccessibleDescription(
      /choose a destination airport/i,
    )
    expect(screen.getByLabelText(/^outbound date$/i)).toHaveAccessibleDescription(
      /choose an outbound date/i,
    )

    fireEvent.click(screen.getByLabelText(/one-way journey/i))
    expect(screen.queryByLabelText(/^return date$/i)).not.toBeInTheDocument()
    fireEvent.click(screen.getByLabelText(/return journey/i))
    expect(screen.getByLabelText(/^return date$/i)).toHaveValue('')
    fireEvent.click(screen.getByRole('button', { name: /create alert/i }))
    expect(screen.getByLabelText(/^return date$/i)).toHaveAccessibleDescription(
      /choose a return date/i,
    )
  })

  test('requires a service channel but keeps marketing optional', () => {
    const onSubmit = vi.fn()
    render(
      <AlertForm
        airports={createSeedState().airports}
        initialDraft={{
          ...validDraft,
          notifications: { email: false, push: false },
          marketingConsent: false,
        }}
        today="2026-07-15"
        submitLabel="Create alert"
        onSubmit={onSubmit}
      />,
    )

    fireEvent.click(screen.getByRole('button', { name: /create alert/i }))

    expect(onSubmit).not.toHaveBeenCalled()
    expect(screen.getByRole('group', { name: /service notifications/i })).toHaveAccessibleDescription(
      /choose email or push notifications/i,
    )

    fireEvent.click(screen.getByLabelText(/email notification/i))
    fireEvent.click(screen.getByRole('button', { name: /create alert/i }))

    expect(onSubmit).toHaveBeenCalledWith(validDraft)
    expect(screen.getByLabelText(/marketing offers/i)).not.toBeChecked()
  })

  test('uses Tailfin while the alert action is pending', () => {
    render(
      <AlertForm
        airports={createSeedState().airports}
        initialDraft={validDraft}
        today="2026-07-15"
        submitLabel="Save changes"
        isSubmitting
        onSubmit={vi.fn()}
      />,
    )

    expect(screen.getByTestId('tailfin-loader-alert-form')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /save changes/i })).toBeDisabled()
  })
})
