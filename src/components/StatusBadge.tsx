import {
  BadgeComponent,
  BadgeSize,
  BadgeStatus,
} from '@vaad1st/component.atom.badge'
import '@vaad1st/component.atom.badge/dist/index.css'

import type { AlertStatus } from '../domain/types'

interface StatusBadgeProps {
  status: AlertStatus
}

const badgeStatus: Record<AlertStatus, BadgeStatus> = {
  Watching: BadgeStatus.Information,
  'Match found': BadgeStatus.Success,
  Expired: BadgeStatus.Neutral,
  Cancelled: BadgeStatus.Warning,
  Booked: BadgeStatus.Promotional,
}

export function StatusBadge({ status }: StatusBadgeProps) {
  return (
    <BadgeComponent
      className="status-badge"
      label={status}
      size={BadgeSize.Small}
      status={badgeStatus[status]}
    />
  )
}
