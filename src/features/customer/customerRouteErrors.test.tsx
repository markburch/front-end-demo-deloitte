import { RouterProvider, createMemoryHistory } from '@tanstack/react-router'
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'

import { createSeedState } from '../../domain/seed'
import type { RewardWatchRepository } from '../../domain/types'
import { createRewardWatchRepository } from '../../repository/rewardWatchRepository'
import { createAppRouter } from '../../router'
import { createMemoryStorage } from '../../test/memoryStorage'

vi.mock('@vaad1st/component.molecule.modal', () => ({
  ModalComponent: () => null,
}))

const seedNotification = createSeedState().notifications[0]
const retryCases = [
  ['/alerts/new', /create a reward seat alert/i],
  ['/alerts/alert-watch-1', /london to new york/i],
  [`/notification/${seedNotification.id}`, /reward seats found/i],
  [seedNotification.deepLink, /complete your reward booking/i],
] as const

describe('customer route recovery', () => {
  test.each(retryCases)('recovers an initial repository read on %s', async (path, expectedHeading) => {
    const repository = failFirstSnapshot()
    const router = createAppRouter({
      repository,
      history: createMemoryHistory({ initialEntries: [path] }),
    })
    render(<RouterProvider router={router} />)

    expect(await screen.findByRole('button', { name: /try again/i })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /try again/i }))
    expect(await screen.findByRole('heading', { name: expectedHeading })).toBeInTheDocument()
  })
})

function failFirstSnapshot(): RewardWatchRepository {
  const repository = createRewardWatchRepository(createMemoryStorage(), { delayMs: 0 })
  let shouldFail = true
  return {
    ...repository,
    async getSnapshot() {
      if (shouldFail) {
        shouldFail = false
        throw new Error('The demo data is temporarily unavailable')
      }
      return repository.getSnapshot()
    },
  }
}
