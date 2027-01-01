import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { MachineToolFlowView } from '../../../headless'
import { MachineToolUpdateFlow } from './MachineToolUpdateFlow'

afterEach(cleanup)

const CONFIRM: MachineToolFlowView = {
  step: 'confirm',
  title: 'Update Android SDK platform 35 → 36',
  lines: ['Overseer runs this on this Mac.'],
  command: 'sdkmanager --install "platforms;android-36"',
  disk: 'Download 62.8 MB · 120 GB free on this Mac',
  checks: [],
  primaryLabel: 'Install',
  secondaryLabel: 'Cancel',
}

const button = (name: string) => screen.getByRole('button', { name }) as HTMLButtonElement

describe('MachineToolUpdateFlow', () => {
  it('shows the download against the free disk and starts on Install', () => {
    const onPrimary = vi.fn()
    render(<MachineToolUpdateFlow view={CONFIRM} onPrimary={onPrimary} onSecondary={vi.fn()} />)
    expect(screen.getByText('Download 62.8 MB · 120 GB free on this Mac')).toBeTruthy()
    expect(screen.queryByRole('alert')).toBeNull()
    fireEvent.click(button('Install'))
    expect(onPrimary).toHaveBeenCalledTimes(1)
  })

  it('holds Install while the disk is too small, saying how much more to free', () => {
    const onPrimary = vi.fn()
    render(
      <MachineToolUpdateFlow
        view={{
          ...CONFIRM,
          diskShort: 'Free 250 MB more on this Mac to install it.',
          primaryDisabled: true,
        }}
        onPrimary={onPrimary}
        onSecondary={vi.fn()}
      />,
    )
    expect(screen.getByRole('alert').textContent).toBe(
      'Free 250 MB more on this Mac to install it.',
    )
    expect(button('Install').disabled).toBe(true)
    fireEvent.click(button('Install'))
    expect(onPrimary).not.toHaveBeenCalled()
  })
})
