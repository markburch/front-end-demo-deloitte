import { useState } from 'react'
import {
  ButtonComponent,
  ButtonPriority,
  ButtonSize,
} from '@vaad1st/component.atom.button'
import '@vaad1st/component.atom.button/dist/index.css'

import { useRewardWatch } from '../repository/RewardWatchContext'
import { AppLoader } from './AppLoader'
import { ConfirmDialog } from './ConfirmDialog'

export function PrototypeToolbar() {
  const [isConfirming, setIsConfirming] = useState(false)
  const { actions, pendingAction } = useRewardWatch()

  function resetDemo() {
    setIsConfirming(false)
    void actions.reset()
  }

  return (
    <aside className="prototype-toolbar" aria-label="Prototype controls">
      <div>
        <strong>Prototype controls</strong>
        <span>Shared customer and business demo data</span>
      </div>
      {pendingAction === 'reset' ? (
        <AppLoader label="Resetting demo" testId="tailfin-loader-reset" />
      ) : (
        <ButtonComponent
          text="Reset demo"
          size={ButtonSize.XSmall}
          priority={ButtonPriority.Secondary}
          onClick={() => setIsConfirming(true)}
        />
      )}
      <ConfirmDialog
        isOpen={isConfirming}
        title="Reset Reward Seat Watch demo"
        description="This will replace all current demo changes with the original alerts, matches and bookings."
        confirmLabel="Yes, reset demo"
        onClose={() => setIsConfirming(false)}
        onConfirm={resetDemo}
      />
    </aside>
  )
}
