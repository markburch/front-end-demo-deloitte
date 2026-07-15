import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { AppLoader } from './AppLoader'

describe('AppLoader', () => {
  it('labels the Virgin loading state', () => {
    render(<AppLoader label="Loading reward alerts" />)

    expect(
      screen.getByRole('status', { name: 'Loading reward alerts' }),
    ).toBeVisible()
    expect(screen.getByTestId('tailfin-loader-component')).toBeVisible()
  })
})
