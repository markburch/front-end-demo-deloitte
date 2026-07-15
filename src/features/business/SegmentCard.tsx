import {
  ButtonComponent,
  ButtonPriority,
} from '@vaad1st/component.atom.button'
import { useId } from 'react'

import type { CrmSegment } from '../../domain/selectors'

const currency = new Intl.NumberFormat('en-GB', {
  style: 'currency',
  currency: 'GBP',
  maximumFractionDigits: 0,
})

interface SegmentCardProps {
  segment: CrmSegment
  onPreview(segment: CrmSegment): void
}

export function SegmentCard({ segment, onPreview }: SegmentCardProps) {
  const titleId = useId()

  return (
    <article className="segment-card" aria-labelledby={titleId}>
      <div className="segment-card__heading">
        <span>Opportunity segment</span>
        <strong>{segment.offerType}</strong>
      </div>
      <h2 id={titleId}>{segment.label}</h2>
      <p>{segment.description}</p>
      <dl className="segment-card__metrics">
        <div>
          <dt>Aggregate audience</dt>
          <dd>{segment.totalMembers}</dd>
        </div>
        <div>
          <dt>Addressable now</dt>
          <dd>{segment.addressableMemberIds.length}</dd>
        </div>
        <div>
          <dt>Projected value</dt>
          <dd>{currency.format(segment.projectedValue)}</dd>
        </div>
      </dl>
      <div className="segment-card__footer">
        <span>{segment.excludedCount} excluded by marketing preference</span>
        <ButtonComponent
          text="Preview offer"
          priority={ButtonPriority.Secondary}
          onClick={() => onPreview(segment)}
        />
      </div>
    </article>
  )
}
