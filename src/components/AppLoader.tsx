import { TailfinLoaderComponent } from '@vaad1st/component.atom.tailfin-loader'
import '@vaad1st/component.atom.tailfin-loader/dist/index.css'

interface AppLoaderProps {
  label: string
}

export function AppLoader({ label }: AppLoaderProps) {
  return (
    <div className="app-loader" role="status" aria-label={label}>
      <TailfinLoaderComponent animate />
    </div>
  )
}
