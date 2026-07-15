import {
  ButtonColour,
  ButtonPriority,
} from '@vaad1st/component.atom.button'
import { ModalComponent } from '@vaad1st/component.molecule.modal'
import '@vaad1st/component.molecule.modal/dist/index.css'
import { useId } from 'react'

interface ConfirmDialogProps {
  isOpen: boolean
  title: string
  description: string
  confirmLabel: string
  onClose(): void
  onConfirm(): void
}

export function ConfirmDialog({
  isOpen,
  title,
  description,
  confirmLabel,
  onClose,
  onConfirm,
}: ConfirmDialogProps) {
  const titleId = useId()

  return (
    <ModalComponent
      ariaLabelledBy={titleId}
      close={onClose}
      isShown={isOpen}
      headerChildren={<h2 id={titleId}>{title}</h2>}
      primaryActionButtonProps={{
        text: confirmLabel,
        priority: ButtonPriority.Primary,
        colour: ButtonColour.Brand,
        onClick: onConfirm,
      }}
      secondaryActionButtonProps={{
        text: 'Keep changes',
        priority: ButtonPriority.Secondary,
        onClick: onClose,
      }}
    >
      <p>{description}</p>
    </ModalComponent>
  )
}
