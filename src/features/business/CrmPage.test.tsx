import { RouterProvider, createMemoryHistory } from '@tanstack/react-router'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'

import type { RewardWatchRepository } from '../../domain/types'
import { createRewardWatchRepository } from '../../repository/rewardWatchRepository'
import { createAppRouter } from '../../router'
import { createMemoryStorage } from '../../test/memoryStorage'

vi.mock('@vaad1st/component.molecule.modal', () => ({
  ModalComponent: ({
    children,
    headerChildren,
    isShown,
    primaryActionButtonProps,
  }: {
    children: React.ReactNode
    headerChildren: React.ReactNode
    isShown: boolean
    primaryActionButtonProps: { text: string; onClick(): void }
  }) =>
    isShown ? (
      <div role="dialog">
        {headerChildren}
        {children}
        <button onClick={primaryActionButtonProps.onClick}>{primaryActionButtonProps.text}</button>
      </div>
    ) : null,
}))

describe('CRM opportunities', () => {
  test('shows five consent-safe opportunity segments and no campaign send action', async () => {
    renderRoute('/business/crm', 20)

    expect(await screen.findByTestId('tailfin-loader-business-crm')).toBeInTheDocument()
    expect(await screen.findByRole('heading', { name: /consent-safe CRM opportunities/i })).toBeInTheDocument()

    expectSegment('Families watching Orlando', 3, 2, '£360')
    expectSegment('Premium cabin intenders', 6, 4, '£960')
    expectSegment('School-holiday planners', 4, 3, '£480')
    expectSegment('Repeat non-bookers', 5, 3, '£360')
    expectSegment('High intent, low points', 4, 3, '£285')
    expect(screen.queryByRole('button', { name: /send|launch|activate/i })).not.toBeInTheDocument()
  })

  test('previews a prototype offer using only marketing-consenting audience IDs', async () => {
    renderRoute('/business/crm')
    const segment = await screen.findByRole('article', { name: /families watching Orlando/i })

    fireEvent.click(within(segment).getByRole('button', { name: /preview offer/i }))

    const dialog = screen.getByRole('dialog')
    expect(within(dialog).getByRole('heading', { name: /family holiday extras/i })).toBeInTheDocument()
    expect(dialog).toHaveTextContent(/prototype only/i)
    expect(dialog).toHaveTextContent(/subject/i)
    expect(dialog).toHaveTextContent(/push preview/i)
    expect(dialog).toHaveTextContent(/\{firstName\}/i)
    expect(dialog).toHaveTextContent(/1 member excluded/i)
    expect(dialog).toHaveTextContent(/member-family/i)
    expect(dialog).toHaveTextContent(/member-repeat/i)
    expect(dialog).not.toHaveTextContent('member-family-optout')
    expect(within(dialog).queryByRole('button', { name: /send|launch|activate/i })).not.toBeInTheDocument()
  })

  test('refreshes demand and CRM counts after a match becomes a booking without remounting', async () => {
    const { repository, router } = renderRoute('/business/crm')

    expect(await screen.findByRole('heading', { name: /consent-safe CRM opportunities/i })).toBeInTheDocument()
    expectSegment('Premium cabin intenders', 6, 4, '£960')
    expectSegment('High intent, low points', 4, 3, '£285')

    await act(() => router.navigate({ to: '/business/demand' }))
    const pressureRow = await screen.findByRole('row', { name: /LHR-LAX Upper Class 2026-10/i })
    expect(pressureRow).toHaveTextContent(/2.*0.*2.0×/)

    const result = await act(() => repository.simulateMatch('alert-watch-6', 'exact'))
    await act(() =>
      repository.completeBooking(result.notification.id, {
        pointsSpent: result.inventoryEvent.pointsPrice,
        taxes: result.inventoryEvent.taxes,
        fees: 35,
        ancillaryRevenue: 0,
      }),
    )

    await waitFor(() => {
      expect(screen.queryByRole('row', { name: /LHR-LAX Upper Class 2026-10/i })).not.toBeInTheDocument()
    })

    act(() => router.history.push('/business/crm'))
    expect(await screen.findByRole('heading', { name: /consent-safe CRM opportunities/i })).toBeInTheDocument()
    expectSegment('Premium cabin intenders', 5, 3, '£720')
    expectSegment('High intent, low points', 3, 2, '£190')
  })

  test('recovers an initial CRM repository read failure', async () => {
    const repository = failFirstSnapshot()
    const router = createAppRouter({
      repository,
      history: createMemoryHistory({ initialEntries: ['/business/crm'] }),
    })
    render(<RouterProvider router={router} />)

    expect(await screen.findByRole('alert')).toHaveTextContent(/temporarily unavailable/i)
    fireEvent.click(screen.getByRole('button', { name: /try again/i }))
    expect(await screen.findByRole('heading', { name: /consent-safe CRM opportunities/i })).toBeInTheDocument()
  })
})

function renderRoute(path: string, delayMs = 0) {
  const repository = createRewardWatchRepository(createMemoryStorage(), { delayMs })
  const router = createAppRouter({
    repository,
    history: createMemoryHistory({ initialEntries: [path] }),
  })
  render(<RouterProvider router={router} />)
  return { repository, router }
}

function expectSegment(label: string, total: number, addressable: number, value: string) {
  const segment = screen.getByRole('article', { name: label })
  expect(within(segment).getByText('Aggregate audience').parentElement).toHaveTextContent(String(total))
  expect(within(segment).getByText('Addressable now').parentElement).toHaveTextContent(String(addressable))
  expect(within(segment).getByText('Projected value').parentElement).toHaveTextContent(value)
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
