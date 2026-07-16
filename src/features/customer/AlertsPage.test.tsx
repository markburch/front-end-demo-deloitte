import { render, screen, within } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { describe, expect, test } from 'vitest'

import { createRewardWatchRepository } from '../../repository/rewardWatchRepository'
import { RewardWatchProvider } from '../../repository/RewardWatchContext'
import { createMemoryStorage } from '../../test/memoryStorage'
import { AlertsPage } from './AlertsPage'
import { CustomerShell } from './CustomerShell'

function renderPage(repository = createRewardWatchRepository(createMemoryStorage(), { delayMs: 0 })) {
  render(
    <RewardWatchProvider repository={repository}>
      <CustomerShell>
        <AlertsPage />
      </CustomerShell>
    </RewardWatchProvider>,
  )

  return repository
}

describe('AlertsPage', () => {
  test('presents the Flying Club account and separates active alert history', async () => {
    renderPage()
    const customerStyles = readFileSync('src/styles/customer.scss', 'utf8')

    expect(await screen.findByRole('heading', { name: /red seat alert/i })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /my reward seat alerts/i })).toBeInTheDocument()
    expect(customerStyles).toMatch(/\.alerts-page__heading[\s\S]*?h2\s*{[^}]*margin:\s*1rem 0 1\.25rem/)
    expect(screen.getByText('Flying Club')).toBeInTheDocument()
    expect(screen.getByText(/welcome back, amelia/i)).toBeInTheDocument()
    expect(screen.getByText(/welcome back, amelia/i).parentElement).toHaveClass(
      'flying-club-hero__inner',
      { exact: true },
    )
    expect(screen.getByRole('navigation', { name: /flying club account/i })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /create new alert/i })).toHaveAttribute(
      'href',
      '/alerts/new',
    )
    expect(screen.getByRole('link', { name: /business experience/i })).toHaveAttribute(
      'href',
      '/business',
    )

    const activeSection = screen.getByRole('region', { name: /active watches/i })
    expect(within(activeSection).getAllByRole('listitem')).toHaveLength(2)
    expect(within(activeSection).getByText('Watching')).toBeInTheDocument()
    expect(within(activeSection).getByText('Match found')).toBeInTheDocument()
    expect(within(activeSection).getByText(/lhr to jfk/i)).toBeInTheDocument()
    expect(within(activeSection).getByText(/10 oct 2026/i)).toBeInTheDocument()
    expect(within(activeSection).getByText(/premium/i)).toBeInTheDocument()
    expect(within(activeSection).getAllByText(/2 seats/i)).not.toHaveLength(0)

    const historySection = screen.getByRole('region', { name: /watch history/i })
    expect(within(historySection).getAllByRole('listitem')).toHaveLength(2)
    expect(within(historySection).getByText('Booked')).toBeInTheDocument()
    expect(within(historySection).getByText('Cancelled')).toBeInTheDocument()
  })

  test('shows a useful empty state when the member has no alerts', async () => {
    const repository = createRewardWatchRepository(createMemoryStorage(), { delayMs: 0 })
    const state = await repository.getSnapshot()
    const alertIds = state.alerts
      .filter(({ memberId }) => memberId === state.currentMemberId)
      .map(({ id }) => id)

    for (const id of alertIds) await repository.deleteAlert(id)

    renderPage(repository)

    expect(await screen.findByRole('heading', { name: /start watching for reward seats/i })).toBeInTheDocument()
    expect(screen.getByText(/tell us where and when you want to travel/i)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /create your first alert/i })).toHaveAttribute(
      'href',
      '/alerts/new',
    )
  })
})
