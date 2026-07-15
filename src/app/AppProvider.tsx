import { useState, type PropsWithChildren } from 'react'

import type { RewardWatchRepository } from '../domain/types'
import { createRewardWatchRepository } from '../repository/rewardWatchRepository'
import { RewardWatchProvider } from '../repository/RewardWatchContext'

interface AppProviderProps extends PropsWithChildren {
  repository?: RewardWatchRepository
}

export function AppProvider({ children, repository: suppliedRepository }: AppProviderProps) {
  const [repository] = useState(
    () => suppliedRepository ?? createRewardWatchRepository(window.localStorage),
  )

  return <RewardWatchProvider repository={repository}>{children}</RewardWatchProvider>
}
