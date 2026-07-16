import { TailfinLoaderComponent } from '@vaad1st/component.atom.tailfin-loader'
import '@vaad1st/component.atom.tailfin-loader/dist/index.css'
import { useEffect } from 'react'

interface AppLoaderProps {
  fullscreen?: boolean
  label: string
  testId?: string
}

export function AppLoader({ fullscreen = false, label, testId }: AppLoaderProps) {
  useEffect(() => {
    if (!fullscreen) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [fullscreen])

  return (
    <div
      className={`app-loader${fullscreen ? ' app-loader--fullscreen' : ''}`}
      role="status"
      aria-label={label}
    >
      <TailfinLoaderComponent animate testId={testId} />
    </div>
  )
}
