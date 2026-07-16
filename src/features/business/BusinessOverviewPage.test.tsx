import { RouterProvider, createMemoryHistory } from '@tanstack/react-router'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'

vi.mock('@vaad1st/component.atom.carrier-logo', () => ({
  CarrierLogoComponent: ({
    code,
    optimised,
    testId,
    ...props
  }: {
    code: string
    optimised?: boolean
    testId?: string
    'aria-hidden'?: boolean | 'true' | 'false'
  }) => (
    <span
      data-testid={testId}
      data-code={code}
      data-optimised={String(optimised)}
      {...props}
    />
  ),
}))

import type { RewardWatchRepository } from '../../domain/types'
import { createRewardWatchRepository } from '../../repository/rewardWatchRepository'
import { createAppRouter } from '../../router'
import { createMemoryStorage } from '../../test/memoryStorage'

describe('business overview', () => {
  test('shows exact executive metrics and demand intelligence', async () => {
    const baseRepository = createRewardWatchRepository(createMemoryStorage(), {
      delayMs: 0,
    })
    let releaseLoad: () => void = () => undefined
    const loadGate = new Promise<void>((resolve) => {
      releaseLoad = resolve
    })
    const repository: RewardWatchRepository = {
      ...baseRepository,
      async getSnapshot() {
        await loadGate
        return baseRepository.getSnapshot()
      },
    }
    const router = createAppRouter({
      repository,
      history: createMemoryHistory({ initialEntries: ['/business'] }),
    })
    render(<RouterProvider router={router} />)

    expect(await screen.findByTestId('tailfin-loader-business-overview')).toBeInTheDocument()
    releaseLoad()
    expect(await screen.findByRole('heading', { name: /red seat alert intelligence/i })).toBeInTheDocument()

    expect(metric('Total alerts')).toHaveTextContent('20')
    expect(metric('Active alerts')).toHaveTextContent('11')
    expect(metric('Fulfilled alerts')).toHaveTextContent('6')
    expect(metric('Expired alerts')).toHaveTextContent('3')
    expect(metric('Bookings')).toHaveTextContent('3')
    expect(metric('Alert conversion')).toHaveTextContent('15.0%')
    expect(metric('Revenue')).toHaveTextContent('£1,713')

    expect(screen.getByRole('heading', { name: /most watched routes/i })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /cabin demand/i })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /travel month demand/i })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /party size demand/i })).toBeInTheDocument()
    const pressure = screen.getByRole('region', { name: /highest unmet demand/i })
    expect(within(pressure).getByText(/lhr.*mco/i)).toBeInTheDocument()
    expect(within(pressure).getByText(/5 requested seats.*0 available/i)).toBeInTheDocument()
    expect(
      within(pressure).getByText(/demand-to-inventory/i).parentElement,
    ).toHaveTextContent(/5.0×demand-to-inventory/i)
  })

  test('updates booking, conversion, and revenue metrics without remounting', async () => {
    const repository = createRewardWatchRepository(createMemoryStorage(), { delayMs: 0 })
    const router = createAppRouter({
      repository,
      history: createMemoryHistory({ initialEntries: ['/business'] }),
    })
    render(<RouterProvider router={router} />)

    expect(await screen.findByRole('heading', { name: /red seat alert intelligence/i })).toBeInTheDocument()
    expect(metric('Bookings')).toHaveTextContent('3')

    await act(() =>
      repository.completeBooking('notification-1', {
        pointsSpent: 115_000,
        taxes: 410,
        fees: 35,
        ancillaryRevenue: 0,
      }),
    )

    await waitFor(() => expect(metric('Bookings')).toHaveTextContent('4'))
    expect(metric('Alert conversion')).toHaveTextContent('20.0%')
    expect(metric('Revenue')).toHaveTextContent('£2,158')
  })

  test('uses client-side navigation between business dashboards', async () => {
    const repository = createRewardWatchRepository(createMemoryStorage(), { delayMs: 0 })
    const router = createAppRouter({
      repository,
      history: createMemoryHistory({ initialEntries: ['/business'] }),
    })
    render(<RouterProvider router={router} />)

    expect(await screen.findByRole('heading', { name: /red seat alert intelligence/i })).toBeInTheDocument()
    let clientHandled = false
    const captureNavigation = (event: MouseEvent) => {
      clientHandled = event.defaultPrevented
      event.preventDefault()
    }
    document.addEventListener('click', captureNavigation)
    fireEvent.click(screen.getByRole('link', { name: /CRM opportunities/i }))
    document.removeEventListener('click', captureNavigation)

    expect(clientHandled).toBe(true)
  })

  test('uses the official carrier logo in the client-side business home link', async () => {
    const repository = createRewardWatchRepository(createMemoryStorage(), { delayMs: 0 })
    const router = createAppRouter({
      repository,
      history: createMemoryHistory({ initialEntries: ['/business/demand'] }),
    })
    render(<RouterProvider router={router} />)

    expect(await screen.findByRole('heading', { name: /reward demand explorer/i })).toBeInTheDocument()
    const homeLink = screen.getByRole('link', {
      name: 'Virgin Atlantic Red Seat Alert intelligence home',
    })
    const logo = within(homeLink).getByTestId('business-carrier-logo')
    expect(logo).toHaveAttribute('data-code', 'VS')
    expect(logo).toHaveAttribute('data-optimised', 'true')
    expect(logo).toHaveAttribute('aria-hidden', 'true')
    expect(within(homeLink).getByText('Red Seat Alert intelligence')).toHaveClass(
      'business-brand__title',
    )
    expect(within(homeLink).getByText('Commercial decision workspace')).toHaveClass(
      'business-brand__subtitle',
    )

    let clientHandled = false
    const captureNavigation = (event: MouseEvent) => {
      clientHandled = event.defaultPrevented
      event.preventDefault()
    }
    document.addEventListener('click', captureNavigation)
    fireEvent.click(homeLink)
    document.removeEventListener('click', captureNavigation)

    expect(clientHandled).toBe(true)
  })

  test.each([
    ['/business', /red seat alert intelligence/i],
    ['/business/demand', /reward demand explorer/i],
  ])('recovers an initial repository read on %s', async (path, expectedHeading) => {
    const repository = failFirstSnapshot()
    const router = createAppRouter({
      repository,
      history: createMemoryHistory({ initialEntries: [path] }),
    })
    render(<RouterProvider router={router} />)

    expect(await screen.findByRole('alert')).toHaveTextContent(/temporarily unavailable/i)
    fireEvent.click(screen.getByRole('button', { name: /try again/i }))
    expect(await screen.findByRole('heading', { name: expectedHeading })).toBeInTheDocument()
  })
})

function metric(label: string) {
  return screen.getByRole('group', { name: label })
}

function failFirstSnapshot(): RewardWatchRepository {
  const repository = createRewardWatchRepository(createMemoryStorage(), { delayMs: 0 })
  let shouldFail = true
  return {
    ...repository,
    async getSnapshot() {
      if (shouldFail) {
        shouldFail = false
        throw new Error('Reward intelligence is temporarily unavailable')
      }
      return repository.getSnapshot()
    },
  }
}
