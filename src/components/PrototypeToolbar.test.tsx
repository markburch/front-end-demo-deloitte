import {
  fireEvent,
  render,
  screen,
  waitForElementToBeRemoved,
  within,
} from '@testing-library/react'
import type { ReactNode } from 'react'
import { describe, expect, test, vi } from 'vitest'

vi.mock('@vaad1st/component.molecule.modal', () => ({
  ModalComponent: ({
    ariaLabelledBy,
    children,
    headerChildren,
    isShown,
    primaryActionButtonProps,
    secondaryActionButtonProps,
  }: {
    ariaLabelledBy: string
    children: ReactNode
    headerChildren: ReactNode
    isShown: boolean
    primaryActionButtonProps: { text: string; onClick(): void }
    secondaryActionButtonProps: { text: string; onClick(): void }
  }) =>
    isShown ? (
      <div role="dialog" aria-labelledby={ariaLabelledBy}>
        {headerChildren}
        {children}
        <button type="button" onClick={secondaryActionButtonProps.onClick}>
          {secondaryActionButtonProps.text}
        </button>
        <button type="button" onClick={primaryActionButtonProps.onClick}>
          {primaryActionButtonProps.text}
        </button>
      </div>
    ) : null,
}))

import { createRewardWatchRepository } from '../repository/rewardWatchRepository'
import { RewardWatchProvider } from '../repository/RewardWatchContext'
import { createMemoryStorage } from '../test/memoryStorage'
import { PrototypeToolbar } from './PrototypeToolbar'

describe('PrototypeToolbar', () => {
  test('requires confirmation and uses Tailfin while restoring demo data', async () => {
    const repository = createRewardWatchRepository(createMemoryStorage(), { delayMs: 30 })
    const original = await repository.getSnapshot()
    await repository.deleteAlert('alert-watch-1')

    render(
      <RewardWatchProvider repository={repository}>
        <PrototypeToolbar />
      </RewardWatchProvider>,
    )

    expect(await screen.findByText(/prototype controls/i)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /reset demo/i }))

    const dialog = screen.getByRole('dialog', { name: /reset reward seat watch demo/i })
    expect(within(dialog).getByText(/replace all current demo changes/i)).toBeInTheDocument()
    fireEvent.click(within(dialog).getByRole('button', { name: /yes, reset demo/i }))

    expect(await screen.findByTestId('tailfin-loader-reset')).toBeInTheDocument()
    await waitForElementToBeRemoved(() => screen.queryByTestId('tailfin-loader-reset'))

    expect((await repository.getSnapshot()).alerts).toHaveLength(original.alerts.length)
  })
})
