import { RouterProvider, createMemoryHistory } from '@tanstack/react-router'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'

import { createRewardWatchRepository } from '../../repository/rewardWatchRepository'
import { createMemoryStorage } from '../../test/memoryStorage'
import { createAppRouter } from '../../router'

vi.mock('@vaad1st/component.molecule.modal', () => ({
  ModalComponent: ({
    children,
    isShown,
    primaryActionButtonProps,
    secondaryActionButtonProps,
  }: {
    children: React.ReactNode
    isShown: boolean
    primaryActionButtonProps: { text: string; onClick(): void }
    secondaryActionButtonProps: { text: string; onClick(): void }
  }) =>
    isShown ? (
      <div role="dialog">
        {children}
        <button onClick={primaryActionButtonProps.onClick}>{primaryActionButtonProps.text}</button>
        <button onClick={secondaryActionButtonProps.onClick}>{secondaryActionButtonProps.text}</button>
      </div>
    ) : null,
}))

function renderRoute(path: string, delayMs = 0) {
  const repository = createRewardWatchRepository(createMemoryStorage(), { delayMs })
  const router = createAppRouter({
    repository,
    history: createMemoryHistory({ initialEntries: [path] }),
  })
  render(<RouterProvider router={router} />)
  return repository
}

describe('alert CRUD journey', () => {
  test('creates an alert, confirms it, and shows every saved setting', async () => {
    const repository = renderRoute('/alerts/new', 20)

    expect(await screen.findByRole('heading', { name: /create a reward seat alert/i })).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText(/origin airport/i), { target: { value: 'LHR' } })
    fireEvent.change(screen.getByLabelText(/destination airport/i), { target: { value: 'MCO' } })
    fireEvent.change(screen.getByLabelText(/outbound start/i), { target: { value: '2026-11-01' } })
    fireEvent.change(screen.getByLabelText(/outbound end/i), { target: { value: '2026-11-03' } })
    fireEvent.change(screen.getByLabelText(/return start/i), { target: { value: '2026-11-10' } })
    fireEvent.change(screen.getByLabelText(/return end/i), { target: { value: '2026-11-12' } })
    fireEvent.change(screen.getByLabelText(/^cabin$/i), { target: { value: 'Upper Class' } })
    fireEvent.change(screen.getByLabelText(/number of seats/i), { target: { value: '4' } })
    fireEvent.click(screen.getByLabelText(/push notification/i))
    fireEvent.click(screen.getByRole('button', { name: /create alert/i }))

    expect(screen.getByTestId('tailfin-loader-alert-form')).toBeInTheDocument()
    const confirmationHeading = await screen.findByRole('heading', { name: /your watch is live/i })
    expect(confirmationHeading).toHaveFocus()
    expect(screen.getByText(/lhr to mco/i)).toBeInTheDocument()
    expect(screen.getByText(/upper class/i)).toBeInTheDocument()
    expect(screen.getByText(/4 seats/i)).toBeInTheDocument()
    expect(screen.getByText(/email and push/i)).toBeInTheDocument()
    expect(screen.getByText(/marketing offers off/i)).toBeInTheDocument()

    const state = await repository.getSnapshot()
    expect(state.alerts.some(({ origin, destination }) => origin === 'LHR' && destination === 'MCO')).toBe(true)
  })

  test('edits, cancels, and permanently deletes an alert through confirmations', async () => {
    const repository = renderRoute('/alerts/alert-watch-1', 20)

    expect(await screen.findByRole('heading', { name: /london to new york/i })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /edit alert/i }))
    expect(await screen.findByRole('heading', { name: /edit reward seat alert/i })).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText(/^cabin$/i), { target: { value: 'Economy' } })
    fireEvent.change(screen.getByLabelText(/number of seats/i), { target: { value: '3' } })
    fireEvent.click(screen.getByRole('button', { name: /save changes/i }))

    expect(await screen.findByText(/alert updated/i)).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /london to new york/i })).toHaveFocus()
    expect(screen.getByText(/3 seats/i)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /cancel alert/i }))
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: /^cancel alert$/i }))
    expect(screen.getByTestId('tailfin-loader-alert-action')).toBeInTheDocument()

    await waitFor(() => expect(screen.getByText('Cancelled')).toBeInTheDocument())
    expect(screen.getByRole('status')).toHaveTextContent(/alert status: cancelled/i)
    expect((await repository.getSnapshot()).alerts.find(({ id }) => id === 'alert-watch-1')?.status).toBe('Cancelled')

    fireEvent.click(screen.getByRole('button', { name: /permanently delete/i }))
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: /delete permanently/i }))
    expect(screen.getByTestId('tailfin-loader-alert-action')).toBeInTheDocument()

    expect(await screen.findByRole('link', { name: /create new alert/i })).toBeInTheDocument()
    expect((await repository.getSnapshot()).alerts.some(({ id }) => id === 'alert-watch-1')).toBe(false)
  })

  test('offers a safe recovery when an alert id is missing', async () => {
    renderRoute('/alerts/not-a-real-alert')

    expect(await screen.findByRole('heading', { name: /alert not found/i })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /back to your alerts/i })).toHaveAttribute('href', '/')
  })
})
