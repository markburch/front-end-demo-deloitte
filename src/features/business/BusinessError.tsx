import { AlertComponent, AlertStatus } from '@vaad1st/component.molecule.alert'
import '@vaad1st/component.molecule.alert/dist/index.css'

interface BusinessErrorProps {
  message: string
  onRetry(): void
}

export function BusinessError({ message, onRetry }: BusinessErrorProps) {
  return (
    <div className="business-error" role="alert">
      <AlertComponent status={AlertStatus.Error} title="Reward intelligence is temporarily unavailable">
        {message}
      </AlertComponent>
      <button type="button" onClick={onRetry}>Try again</button>
    </div>
  )
}
