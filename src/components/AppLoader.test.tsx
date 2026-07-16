import { render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import { AppLoader } from './AppLoader'

describe('AppLoader', () => {
  afterEach(() => {
    document.body.style.overflow = ''
  })

  it('labels the Virgin loading state', () => {
    render(<AppLoader label="Loading reward alerts" />)

    const status = screen.getByRole('status', { name: 'Loading reward alerts' })
    expect(status).toBeVisible()
    expect(status).not.toHaveClass('app-loader--fullscreen')
    expect(document.body.style.overflow).toBe('')
    expect(screen.getByTestId('tailfin-loader-component')).toBeVisible()
  })

  it('blocks the viewport and restores existing body overflow in fullscreen mode', () => {
    document.body.style.overflow = 'clip'
    const { unmount } = render(
      <AppLoader fullscreen label="Loading Red Seat Alert" />,
    )

    expect(
      screen.getByRole('status', { name: 'Loading Red Seat Alert' }),
    ).toHaveClass('app-loader--fullscreen')
    expect(document.body.style.overflow).toBe('hidden')

    unmount()
    expect(document.body.style.overflow).toBe('clip')
  })
})
