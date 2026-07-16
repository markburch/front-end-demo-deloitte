import { AlertComponent, AlertStatus } from '@vaad1st/component.molecule.alert'
import { useState } from 'react'

import { AppLoader } from '../../components/AppLoader'
import { selectCrmSegments, type CrmSegment } from '../../domain/selectors'
import { useRewardWatch } from '../../repository/RewardWatchContext'
import { BusinessError } from './BusinessError'
import { OfferPreview } from './OfferPreview'
import { SegmentCard } from './SegmentCard'

export function CrmPage() {
  const { state, isLoading, error, refresh } = useRewardWatch()
  const [preview, setPreview] = useState<CrmSegment | null>(null)

  if (error) return <BusinessError message={error.message} onRetry={() => void refresh()} />
  if (isLoading || !state) {
    return <AppLoader fullscreen label="Loading CRM opportunities" testId="tailfin-loader-business-crm" />
  }

  const segments = selectCrmSegments(state)
  const addressableMembers = new Set(segments.flatMap(({ addressableMemberIds }) => addressableMemberIds))
  const excludedMembers = new Set(
    segments.flatMap(({ memberIds, addressableMemberIds }) =>
      memberIds.filter((memberId) => !addressableMemberIds.includes(memberId)),
    ),
  )

  return (
    <div className="business-page crm-page">
      <header className="business-page__heading">
        <div>
          <p className="business-eyebrow">Demand intelligence / CRM activation</p>
          <h1>Consent-safe CRM opportunities</h1>
          <p>Turn active reward intent into relevant previews without overriding member choice.</p>
        </div>
        <span className="crm-page__addressable">{addressableMembers.size} consented members</span>
      </header>

      <AlertComponent status={AlertStatus.Information} title="Preference-led by design">
        Aggregate opportunity includes matching members. Addressable audience excludes marketing opt-outs before preview generation.
      </AlertComponent>

      <section className="crm-summary" aria-label="CRM opportunity summary">
        <div><strong>{segments.length}</strong><span>live segments</span></div>
        <div><strong>{addressableMembers.size}</strong><span>addressable members</span></div>
        <div><strong>{excludedMembers.size}</strong><span>members protected by opt-out</span></div>
      </section>

      <div className="segment-grid">
        {segments.map((segment) => (
          <SegmentCard key={segment.id} segment={segment} onPreview={setPreview} />
        ))}
      </div>
      <OfferPreview segment={preview} onClose={() => setPreview(null)} />
    </div>
  )
}
