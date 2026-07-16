import { ButtonColour, ButtonPriority } from '@vaad1st/component.atom.button'
import { AlertComponent, AlertStatus } from '@vaad1st/component.molecule.alert'
import { ModalComponent } from '@vaad1st/component.molecule.modal'
import '@vaad1st/component.molecule.modal/dist/index.css'
import { useId } from 'react'

import type { CrmSegment } from '../../domain/selectors'

interface OfferPreviewProps {
  segment: CrmSegment | null
  onClose(): void
}

const messages: Record<string, { subject: string; push: string; rationale: string }> = {
  'families-orlando': {
    subject: '{firstName}, make more of your Orlando family reward trip',
    push: 'Your Orlando watch could go further with family-ready extras.',
    rationale: 'High party-size demand makes pre-booked seats and bags especially relevant.',
  },
  'premium-intenders': {
    subject: '{firstName}, explore more ways to fly in comfort',
    push: 'See reward options shaped around your premium cabin intent.',
    rationale: 'Active Premium and Upper Class watches signal comfort-led purchase intent.',
  },
  'school-holiday-planners': {
    subject: '{firstName}, plan ahead for your school holiday escape',
    push: 'A little planning can make your family reward trip feel effortless.',
    rationale: 'Travel dates and family profile indicate school-holiday planning needs.',
  },
  'repeat-non-bookers': {
    subject: '{firstName}, let us help unlock your next reward trip',
    push: 'Need a hand turning your Red Seat Alert into a booking?',
    rationale: 'Repeated active watches without bookings indicate a need for support.',
  },
  'low-points-high-intent': {
    subject: '{firstName}, bring your next reward trip within reach',
    push: 'Explore ways to boost your points for the trip you are watching.',
    rationale: 'Strong search intent and a lower balance make a points booster relevant.',
  },
}

const defaultMessage = {
  subject: '{firstName}, explore more from your Red Seat Alert',
  push: 'See a relevant Flying Club offer inspired by your active reward search.',
  rationale: 'Active reward intent provides a timely, relevant trigger for this preview.',
}

export function OfferPreview({ segment, onClose }: OfferPreviewProps) {
  const titleId = useId()
  if (!segment) return null
  const message = messages[segment.id] ?? defaultMessage

  return (
    <ModalComponent
      ariaLabelledBy={titleId}
      close={onClose}
      isShown
      headerChildren={<h2 id={titleId}>{segment.offerType}</h2>}
      primaryActionButtonProps={{
        text: 'Close preview',
        priority: ButtonPriority.Primary,
        colour: ButtonColour.Brand,
        onClick: onClose,
      }}
    >
      <div className="offer-preview">
        <AlertComponent status={AlertStatus.Information} title="Prototype only">
          This consent-safe preview cannot send or activate a campaign.
        </AlertComponent>
        <dl className="offer-preview__copy">
          <div>
            <dt>Subject</dt>
            <dd>{message.subject}</dd>
          </div>
          <div>
            <dt>Push preview</dt>
            <dd>{message.push}</dd>
          </div>
          <div>
            <dt>Personalisation tokens</dt>
            <dd><code>{'{firstName}'}</code> <code>{'{watchedRoute}'}</code></dd>
          </div>
          <div>
            <dt>Why this offer</dt>
            <dd>{message.rationale}</dd>
          </div>
        </dl>
        <section className="offer-preview__audience" aria-label="Consent-safe audience sample">
          <h3>Consent-safe audience IDs</h3>
          <p>{segment.addressableMemberIds.join(', ')}</p>
          <strong>{segment.excludedCount} {segment.excludedCount === 1 ? 'member' : 'members'} excluded</strong>
        </section>
      </div>
    </ModalComponent>
  )
}
