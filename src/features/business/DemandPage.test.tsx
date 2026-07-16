import { RouterProvider, createMemoryHistory } from '@tanstack/react-router'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, test } from 'vitest'

import { createRewardWatchRepository } from '../../repository/rewardWatchRepository'
import { createAppRouter } from '../../router'
import { createMemoryStorage } from '../../test/memoryStorage'

describe('business demand explorer', () => {
  test('filters deterministic route pressure and provides an accessible table', async () => {
    const repository = createRewardWatchRepository(createMemoryStorage(), { delayMs: 0 })
    const router = createAppRouter({
      repository,
      history: createMemoryHistory({ initialEntries: ['/business/demand'] }),
    })
    render(<RouterProvider router={router} />)

    expect(await screen.findByRole('heading', { name: /reward demand explorer/i })).toBeInTheDocument()
    const routeFilter = screen.getByRole('combobox', { name: /route/i })
    const cabinFilter = screen.getByRole('combobox', { name: /cabin/i })
    const resultsRegion = screen.getByRole('region', { name: /demand results/i })
    expect(routeFilter.compareDocumentPosition(resultsRegion)).toBe(Node.DOCUMENT_POSITION_FOLLOWING)
    expect(resultsRegion).toHaveAttribute('tabindex', '0')

    const table = within(resultsRegion).getByRole('table', {
      name: /route demand and reward inventory/i,
    })
    const priorityRow = within(table).getByRole('row', { name: /LHR-MCO Economy 2026-12/i })
    expect(within(priorityRow).getByText('5')).toBeInTheDocument()
    expect(within(priorityRow).getByText('0')).toBeInTheDocument()
    expect(within(priorityRow).getByText('5.0×')).toBeInTheDocument()

    fireEvent.change(routeFilter, { target: { value: 'LHR-JFK' } })
    fireEvent.change(cabinFilter, { target: { value: 'Premium' } })

    expect(within(table).getByText('LHR-JFK')).toBeInTheDocument()
    expect(within(table).getByText('2026-10')).toBeInTheDocument()
    expect(within(table).getByText('2.0×')).toBeInTheDocument()
    expect(within(table).queryByText('LHR-MCO')).not.toBeInTheDocument()

    fireEvent.change(routeFilter, { target: { value: 'LHR-MCO' } })
    fireEvent.change(cabinFilter, { target: { value: 'Upper Class' } })
    expect(screen.getByText(/no demand matches these filters/i)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /reset filters/i }))
    expect(within(resultsRegion).getByText('LHR-MCO')).toBeInTheDocument()
  })

  test('shows month and party-size demand on the explorer route', async () => {
    const repository = createRewardWatchRepository(createMemoryStorage(), { delayMs: 0 })
    const router = createAppRouter({
      repository,
      history: createMemoryHistory({ initialEntries: ['/business/demand'] }),
    })
    render(<RouterProvider router={router} />)

    const monthChart = await screen.findByRole('region', { name: /travel month demand/i })
    const partyChart = screen.getByRole('region', { name: /party size demand/i })
    expect(within(monthChart).getByText(/2026-12/)).toBeInTheDocument()
    expect(within(partyChart).getByText(/4 travellers/i)).toBeInTheDocument()

    fireEvent.change(screen.getByRole('combobox', { name: /route/i }), {
      target: { value: 'LHR-BGI' },
    })

    expect(within(monthChart).getByText('2026-12')).toBeInTheDocument()
    expect(within(monthChart).queryByText('2026-04')).not.toBeInTheDocument()
    expect(within(monthChart).queryByText('2026-05')).not.toBeInTheDocument()
  })
})
