import {
  ButtonColour,
  ButtonComponent,
  ButtonPriority,
} from '@vaad1st/component.atom.button'
import '@vaad1st/component.atom.button/dist/index.css'

interface EmptyStateProps {
  title: string
  description: string
  actionLabel: string
  actionHref: string
}

export function EmptyState({
  title,
  description,
  actionLabel,
  actionHref,
}: EmptyStateProps) {
  return (
    <section className="empty-state">
      <span className="empty-state__route" aria-hidden="true">
        LHR <i /> YOUR NEXT TRIP
      </span>
      <h2>{title}</h2>
      <p>{description}</p>
      <ButtonComponent
        as="a"
        href={actionHref}
        text={actionLabel}
        priority={ButtonPriority.Primary}
        colour={ButtonColour.Brand}
      />
    </section>
  )
}
