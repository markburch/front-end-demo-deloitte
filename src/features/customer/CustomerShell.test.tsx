import { render, screen, within } from '@testing-library/react'
import { expect, test, vi } from 'vitest'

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

import { RewardWatchProvider } from '../../repository/RewardWatchContext'
import { createRewardWatchRepository } from '../../repository/rewardWatchRepository'
import { createMemoryStorage } from '../../test/memoryStorage'
import { CustomerShell } from './CustomerShell'

test('uses the official carrier logo in the customer home link', async () => {
  const repository = createRewardWatchRepository(createMemoryStorage(), { delayMs: 0 })

  render(
    <RewardWatchProvider repository={repository}>
      <CustomerShell>
        <p>Customer content</p>
      </CustomerShell>
    </RewardWatchProvider>,
  )

  const homeLink = await screen.findByRole('link', { name: 'Virgin Atlantic home' })
  const logo = within(homeLink).getByTestId('customer-carrier-logo')

  expect(logo).toHaveAttribute('data-code', 'VS')
  expect(logo).toHaveAttribute('data-optimised', 'true')
  expect(logo).toHaveAttribute('aria-hidden', 'true')
  expect(homeLink).not.toHaveTextContent(/virgin atlantic/i)
})
