import { cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { APP_POINTING_DEFAULT_OPTIONS } from '../../../headless/utils/appNotesConstants'
import type { AppPointing } from '../../../headless/utils/appNotesTypes'
import ReportIssueBar, { type ReportIssueBarProps } from './ReportIssueBar'

afterEach(cleanup)

function pointing(): AppPointing {
  return {
    source: { kind: 'overseer', path: '/projects/p', title: 'Home' },
    name: 'Home',
    mode: 'pick',
    onModeChange: vi.fn(),
    options: APP_POINTING_DEFAULT_OPTIONS,
    onOptionsChange: vi.fn(),
    onClose: vi.fn(),
  }
}

function bar(overrides: Partial<ReportIssueBarProps> = {}) {
  const props: ReportIssueBarProps = {
    pointing: pointing(),
    where: 'Overseer · TheFactory UI · Home',
    noteCount: 0,
    onRecord: vi.fn(),
    onOpen: vi.fn(),
    ...overrides,
  }
  return { props, view: render(<ReportIssueBar {...props} />) }
}

describe('ReportIssueBar', () => {
  it('says where, records inside the press and opens the Assistant with the notes', () => {
    const { props, view } = bar({ noteCount: 2 })
    expect(view.getByText('Overseer · TheFactory UI · Home')).toBeTruthy()
    fireEvent.click(view.getByRole('button', { name: 'Record' }))
    expect(props.onRecord).toHaveBeenCalledOnce()
    fireEvent.click(view.getByRole('button', { name: /Open in Assistant/ }))
    expect(props.onOpen).toHaveBeenCalledOnce()
    expect(view.container.querySelector('[data-window-capture]')).toBeTruthy()
  })

  it('says why Record failed', () => {
    const { view } = bar({ error: 'Permission denied' })
    expect(view.getByRole('alert').textContent).toBe('Permission denied')
  })

  it('offers the screen setting after a refusal, and Record stays on to try again', () => {
    const onOpenScreenSettings = vi.fn()
    const { props, view } = bar({ onOpenScreenSettings, error: 'Permission denied' })
    expect(view.getByText('Overseer may not record the screen.')).toBeTruthy()
    fireEvent.click(view.getByRole('button', { name: 'Open settings' }))
    expect(onOpenScreenSettings).toHaveBeenCalledOnce()
    const record = view.getByRole('button', { name: 'Record' }) as HTMLButtonElement
    expect(record.disabled).toBe(false)
    fireEvent.click(record)
    expect(props.onRecord).toHaveBeenCalledOnce()
  })

  it('waits while the screen is asked for', () => {
    const { view } = bar({ busy: true })
    expect((view.getByRole('button', { name: 'Record' }) as HTMLButtonElement).disabled).toBe(true)
  })
})
