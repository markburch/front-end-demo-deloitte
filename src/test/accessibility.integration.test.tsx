import { RouterProvider, createMemoryHistory } from '@tanstack/react-router'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { useEffect, useRef, type ReactNode } from 'react'
import { afterEach, describe, expect, test, vi } from 'vitest'

import { createAppRouter } from '../router'
import { createMemoryStorage } from './memoryStorage'
import { createRewardWatchRepository } from '../repository/rewardWatchRepository'

vi.mock('@vaad1st/component.molecule.modal', () => ({
  ModalComponent: ({
    ariaLabelledBy,
    children,
    close,
    headerChildren,
    isShown,
    primaryActionButtonProps,
    secondaryActionButtonProps,
  }: {
    ariaLabelledBy: string
    children: ReactNode
    close(): void
    headerChildren: ReactNode
    isShown: boolean
    primaryActionButtonProps: { text: string; onClick(): void }
    secondaryActionButtonProps: { text: string; onClick(): void }
  }) => {
    const opener = useRef<HTMLElement | null>(null)

    useEffect(() => {
      if (isShown) opener.current = document.activeElement as HTMLElement
      if (!isShown) opener.current?.focus()
    }, [isShown])

    if (!isShown) return null
    return (
      <div role="dialog" aria-labelledby={ariaLabelledBy}>
        {headerChildren}
        {children}
        <button onClick={primaryActionButtonProps.onClick}>{primaryActionButtonProps.text}</button>
        <button onClick={secondaryActionButtonProps.onClick}>{secondaryActionButtonProps.text}</button>
        <button onClick={close}>Close dialog</button>
      </div>
    )
  },
}))

function renderRoute(path: string, delayMs = 0) {
  const repository = createRewardWatchRepository(createMemoryStorage(), { delayMs })
  const router = createAppRouter({
    repository,
    history: createMemoryHistory({ initialEntries: [path] }),
  })
  render(<RouterProvider router={router} />)
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('application accessibility', () => {
  test('exposes one customer main landmark, named navigation, labelled fields, and focused errors', async () => {
    renderRoute('/alerts/new')

    expect(await screen.findByRole('heading', { name: /create a reward seat alert/i })).toBeInTheDocument()
    expect(screen.getAllByRole('main')).toHaveLength(1)
    expect(screen.getByRole('navigation', { name: /flying club account/i })).toBeInTheDocument()
    expect(screen.getByLabelText(/origin airport/i)).toBeInTheDocument()
    expect(screen.getByRole('group', { name: /service notifications/i })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /create alert/i }))

    const summary = screen.getByRole('alert')
    expect(summary).toHaveFocus()
    expect(screen.getByLabelText(/origin airport/i)).toHaveAttribute('aria-describedby', 'origin-error')
  })

  test('keeps business charts textual, demand results keyboard reachable, and navigation client-side', async () => {
    renderRoute('/business')

    expect(await screen.findByRole('heading', { name: /reward seat watch intelligence/i })).toBeInTheDocument()
    expect(screen.getAllByRole('main')).toHaveLength(1)
    expect(screen.getByRole('navigation', { name: /business intelligence/i })).toBeInTheDocument()

    const cabinChart = screen.getByRole('region', { name: /cabin demand/i })
    expect(cabinChart).toHaveTextContent(/premium/i)
    expect(cabinChart).toHaveTextContent(/seats/i)

    let clientSideNavigation = false
    const demandLink = screen.getByRole('link', { name: /explore unmet demand/i })
    const captureNavigation = (event: MouseEvent) => {
      clientSideNavigation = event.defaultPrevented
      event.preventDefault()
    }
    document.addEventListener('click', captureNavigation)
    fireEvent.click(demandLink)
    document.removeEventListener('click', captureNavigation)
    expect(clientSideNavigation).toBe(true)
  })

  test('provides a polite status announcement and restores focus after closing a dialog', async () => {
    renderRoute('/alerts/alert-watch-1')

    expect(await screen.findByRole('heading', { name: /london to new york/i })).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent(/alert status: watching/i)

    const cancelButton = screen.getByRole('button', { name: /cancel alert/i })
    cancelButton.focus()
    fireEvent.click(cancelButton)
    const dialog = screen.getByRole('dialog')
    fireEvent.click(within(dialog).getByRole('button', { name: /keep changes/i }))

    await waitFor(() => expect(cancelButton).toHaveFocus())
  })

  test('keeps loading state understandable when reduced motion is requested', async () => {
    vi.spyOn(window, 'matchMedia').mockImplementation((query) => ({
      matches: query === '(prefers-reduced-motion: reduce)',
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }))

    renderRoute('/business/demand', 300)

    expect(await screen.findByRole('status', { name: /loading reward demand/i })).toBeInTheDocument()
    const results = await screen.findByRole('region', { name: /demand results/i })
    expect(results).toHaveAttribute('tabindex', '0')
    expect(within(results).getByText(/route demand and reward inventory/i)).toBeInTheDocument()
  })
})
