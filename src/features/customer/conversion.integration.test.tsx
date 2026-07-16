import { RouterProvider, createMemoryHistory } from '@tanstack/react-router'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'

import { selectOverview } from '../../domain/selectors'
import { createRewardWatchRepository } from '../../repository/rewardWatchRepository'
import { createAppRouter } from '../../router'
import { createMemoryStorage } from '../../test/memoryStorage'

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

test('converts an exact match through notification into one idempotent booking', async () => {
  const repository = createRewardWatchRepository(createMemoryStorage(), { delayMs: 20 })
  const initialState = await repository.getSnapshot()
  const initialMetrics = selectOverview(initialState)
  const router = createAppRouter({
    repository,
    history: createMemoryHistory({ initialEntries: ['/alerts/alert-watch-1'] }),
  })
  render(<RouterProvider router={router} />)

  fireEvent.click(await screen.findByRole('button', { name: /simulate exact match/i }))
  expect(screen.getByTestId('tailfin-loader-match-simulation')).toBeInTheDocument()

  expect(await screen.findByRole('heading', { name: /reward seats found/i })).toBeInTheDocument()
  const matchedFlight = screen.getByRole('region', { name: /matched reward flight/i })
  expect(within(matchedFlight).getByLabelText(/lhr to jfk/i)).toBeInTheDocument()
  expect(within(matchedFlight).getByText(/10 oct 2026/i)).toBeInTheDocument()
  expect(within(matchedFlight).getByText(/^premium$/i)).toBeInTheDocument()
  expect(within(matchedFlight).getByText(/2 seats/i)).toBeInTheDocument()
  expect(within(matchedFlight).getByText(/85,000 points/i)).toBeInTheDocument()
  expect(within(matchedFlight).getByText(/£410/i)).toBeInTheDocument()

  const emailPreview = screen.getByRole('region', { name: /email preview/i })
  const pushPreview = screen.getByRole('region', { name: /push preview/i })
  expect(within(emailPreview).getByText(/reward seats found/i)).toBeInTheDocument()
  expect(within(pushPreview).getByText(/lhr to jfk/i)).toBeInTheDocument()

  fireEvent.click(screen.getByRole('button', { name: /book now/i }))
  expect(await screen.findByRole('heading', { name: /complete your reward booking/i })).toBeInTheDocument()
  expect(router.state.location.search).toMatchObject({
    origin: 'LHR',
    destination: 'JFK',
    outbound: '2026-10-10',
    return: '2026-10-17',
    cabin: 'Premium',
    seats: 2,
  })
  expect(screen.getByText(/amelia.*184,500 points/i)).toBeInTheDocument()
  expect(screen.getByText(/this is a simulated booking/i)).toBeInTheDocument()

  fireEvent.click(screen.getByLabelText(/choose seats/i))
  fireEvent.click(screen.getByLabelText(/add checked bag/i))
  const completeButton = screen.getByRole('button', { name: /complete simulated booking/i })
  act(() => {
    completeButton.click()
    completeButton.click()
  })
  expect(screen.getByTestId('tailfin-loader-booking')).toBeInTheDocument()

  expect(await screen.findByRole('heading', { name: /booking confirmed/i })).toBeInTheDocument()
  expect(screen.getByText(/booked/i)).toBeInTheDocument()
  expect(screen.getByRole('link', { name: /view your alert/i })).toHaveAttribute(
    'href',
    '/alerts/alert-watch-1',
  )
  expect(screen.getByRole('link', { name: /open business overview/i })).toHaveAttribute(
    'href',
    '/business',
  )

  await waitFor(async () => {
    const finalState = await repository.getSnapshot()
    expect(finalState.bookings).toHaveLength(initialState.bookings.length + 1)
    const finalMetrics = selectOverview(finalState)
    expect(finalMetrics.bookings).toBe(initialMetrics.bookings + 1)
    expect(finalMetrics.conversionRate).toBe((initialMetrics.bookings + 1) / initialMetrics.totalAlerts)
    expect(finalMetrics.revenue).toBe(initialMetrics.revenue + 410 + 35 + 95)
  })
})

test('uses the notification relationship when a booking alert query is stale', async () => {
  const repository = createRewardWatchRepository(createMemoryStorage(), { delayMs: 0 })
  const state = await repository.getSnapshot()
  const notification = state.notifications.find(({ id }) => id === 'notification-1')!
  const staleLink = notification.deepLink.replace(
    'alertId=alert-match-found-1',
    'alertId=not-the-notification-alert',
  )
  const router = createAppRouter({
    repository,
    history: createMemoryHistory({ initialEntries: [staleLink] }),
  })
  render(<RouterProvider router={router} />)

  expect(await screen.findByRole('heading', { name: /complete your reward booking/i })).toBeInTheDocument()
})

test('renders canonical inventory when duplicated booking details are malformed', async () => {
  const repository = createRewardWatchRepository(createMemoryStorage(), { delayMs: 0 })
  const state = await repository.getSnapshot()
  const notification = state.notifications.find(({ id }) => id === 'notification-1')!
  const tamperedLink = notification.deepLink
    .replace('outbound=2026-12-18', 'outbound=not-a-date')
    .replace('return=2026-12-25', 'return=also-not-a-date')
    .replace('seats=2', 'seats=not-a-number')
  const router = createAppRouter({
    repository,
    history: createMemoryHistory({ initialEntries: [tamperedLink] }),
  })
  render(<RouterProvider router={router} />)

  expect(
    await screen.findByRole('heading', { name: /complete your reward booking/i }),
  ).toBeInTheDocument()
  expect(screen.getByText(/fri 18 dec 2026/i)).toBeInTheDocument()
  expect(screen.getByText(/fri 25 dec 2026/i)).toBeInTheDocument()
  expect(screen.getByText(/2 seats/i)).toBeInTheDocument()
})
