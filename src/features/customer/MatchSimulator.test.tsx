import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'

import { RewardWatchProvider, useRewardWatch } from '../../repository/RewardWatchContext'
import { createRewardWatchRepository } from '../../repository/rewardWatchRepository'
import { createMemoryStorage } from '../../test/memoryStorage'
import { MatchSimulator } from './MatchSimulator'

function SimulatorHarness({ onMatched }: { onMatched: (notificationId: string) => void }) {
  const { state } = useRewardWatch()
  if (!state) return null
  const alert = state.alerts.find(({ id }) => id === 'alert-watch-1')!
  return (
    <MatchSimulator
      alert={alert}
      airports={state.airports}
      onMatched={({ notification }) => onMatched(notification.id)}
    />
  )
}

describe('MatchSimulator', () => {
  test('explains all six scenarios and disables alternatives outside the preferences', async () => {
    const repository = createRewardWatchRepository(createMemoryStorage(), { delayMs: 0 })
    render(
      <RewardWatchProvider repository={repository}>
        <SimulatorHarness onMatched={vi.fn()} />
      </RewardWatchProvider>,
    )

    expect(await screen.findByRole('heading', { name: /simulate reward availability/i })).toBeInTheDocument()
    expect(screen.getAllByRole('listitem')).toHaveLength(6)
    expect(screen.getByRole('button', { name: /simulate exact match/i })).toBeEnabled()
    expect(screen.getByRole('button', { name: /simulate nearby date/i })).toBeEnabled()
    expect(screen.getByRole('button', { name: /simulate nearby airport/i })).toBeEnabled()
    expect(screen.getByRole('button', { name: /simulate alternative cabin/i })).toBeEnabled()
    expect(screen.getByRole('button', { name: /simulate split seats/i })).toBeDisabled()
    expect(screen.getByText(/enable split seats to use this option/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /simulate outbound only/i })).toBeEnabled()
  })

  test('shows Tailfin and creates one linked match and notification', async () => {
    const onMatched = vi.fn()
    const repository = createRewardWatchRepository(createMemoryStorage(), { delayMs: 20 })
    const before = await repository.getSnapshot()
    render(
      <RewardWatchProvider repository={repository}>
        <SimulatorHarness onMatched={onMatched} />
      </RewardWatchProvider>,
    )

    fireEvent.click(await screen.findByRole('button', { name: /simulate exact match/i }))
    expect(screen.getByTestId('tailfin-loader-match-simulation')).toBeInTheDocument()

    await waitFor(() => expect(onMatched).toHaveBeenCalledOnce())
    const after = await repository.getSnapshot()
    expect(after.matches).toHaveLength(before.matches.length + 1)
    expect(after.notifications).toHaveLength(before.notifications.length + 1)
    expect(after.alerts.find(({ id }) => id === 'alert-watch-1')?.status).toBe('Match found')
  })
})
