import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { AppWorkStartAsk } from '../../headless/utils/appWorkStartTypes'
import { APP_WORK_START_HEADING } from '../../headless/utils/appWorkStartConstants'
import AppWorkStartDialog from './AppWorkStartDialog'

afterEach(cleanup)

const ASK: AppWorkStartAsk = {
  id: 1,
  draft: { title: 'Sum it up', description: '', features: [], processId: 'sum-up' },
  progress: {},
  busy: false,
  error: null,
  launching: false,
  waiting: 0,
}

function show(ask: Partial<AppWorkStartAsk>) {
  const on = { onStart: vi.fn(), onCancel: vi.fn(), onStartOneShot: vi.fn() }
  render(
    <AppWorkStartDialog
      ask={{ ...ASK, ...ask }}
      onEdit={vi.fn()}
      {...on}
      renderModelChip={(slot) => (
        <button type="button" onClick={() => slot.onPick('large')}>
          {slot.model ?? 'small'}
        </button>
      )}
    />,
  )
  return on
}

describe('AppWorkStartDialog', () => {
  it('starts a one-shot process with just the model picked', () => {
    const on = show({ oneShot: { name: 'Sum up', description: 'Reads the notes.' } })
    expect(screen.getByText('Sum up')).toBeTruthy()
    expect(screen.getByText('Reads the notes.')).toBeTruthy()
    expect(screen.queryByText(APP_WORK_START_HEADING)).toBeNull()
    expect(screen.queryByText('Plan first')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'small' }))
    fireEvent.click(screen.getByRole('button', { name: 'Start' }))
    expect(on.onStartOneShot).toHaveBeenCalledWith({ cliModel: 'large' })
    expect(on.onStart).not.toHaveBeenCalled()
  })

  it('declines a one-shot process on Not now', () => {
    const on = show({ oneShot: { name: 'Sum up' } })
    fireEvent.click(screen.getByRole('button', { name: 'Not now' }))
    expect(on.onCancel).toHaveBeenCalled()
  })

  it('shows nothing while the process is read, and the confirmation for any other', () => {
    show({ checking: true })
    expect(screen.queryByRole('button', { name: 'Start' })).toBeNull()
    cleanup()
    const on = show({})
    expect(screen.getByText(APP_WORK_START_HEADING)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Start' }))
    expect(on.onStart).toHaveBeenCalled()
  })
})
