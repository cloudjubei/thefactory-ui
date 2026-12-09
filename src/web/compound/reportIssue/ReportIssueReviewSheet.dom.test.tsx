import { cleanup, fireEvent, render, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import ReportIssueReviewSheet, { type ReportIssueReviewSheetProps } from './ReportIssueReviewSheet'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

function sheet(overrides: Partial<ReportIssueReviewSheetProps> = {}) {
  const props: ReportIssueReviewSheetProps = {
    clipUrl: null,
    durationMs: 45_000,
    capped: false,
    maxClipMs: 300_000,
    marks: [],
    onMarkNote: vi.fn(),
    onRemoveMark: vi.fn(),
    notes: [],
    streams: [],
    onTick: vi.fn(),
    projects: [],
    projectId: '',
    onProject: vi.fn(),
    text: '',
    onText: vi.fn(),
    error: null,
    opening: false,
    onDiscard: vi.fn(),
    onRecordAgain: vi.fn(),
    onOpen: vi.fn(),
    ...overrides,
  }
  return { props, view: render(<ReportIssueReviewSheet {...props} />) }
}

describe('ReportIssueReviewSheet', () => {
  it('asks before Discard throws the recording away', () => {
    const { props, view } = sheet()
    fireEvent.click(view.getByRole('button', { name: 'Discard' }))
    expect(props.onDiscard).not.toHaveBeenCalled()
    const ask = view.getByRole('group', { name: 'Discard the recording?' })
    fireEvent.click(within(ask).getByRole('button', { name: 'Keep it' }))
    expect(view.queryByRole('group', { name: 'Discard the recording?' })).toBeNull()
    expect(props.onDiscard).not.toHaveBeenCalled()
    fireEvent.click(view.getByRole('button', { name: 'Discard' }))
    fireEvent.click(
      within(view.getByRole('group', { name: 'Discard the recording?' })).getByRole('button', {
        name: 'Discard',
      }),
    )
    expect(props.onDiscard).toHaveBeenCalledOnce()
  })

  it('shows Discard as red text, not a button face whose colour wins over it', () => {
    const { view } = sheet()
    const discard = view.getByRole('button', { name: 'Discard' })
    expect(discard.className).not.toMatch(/\bbtn\b/)
    expect(discard.className).toContain('text-(--color-red-700)')
  })

  it('asks too when the sheet is closed', () => {
    const { props, view } = sheet()
    fireEvent.click(view.getByRole('button', { name: 'Close' }))
    expect(props.onDiscard).not.toHaveBeenCalled()
    expect(view.getByRole('group', { name: 'Discard the recording?' })).toBeTruthy()
  })

  it('can open already asking, as its scene shows it', () => {
    const { view } = sheet({ askDiscard: true })
    expect(view.getByRole('group', { name: 'Discard the recording?' })).toBeTruthy()
  })

  it('waits with Record again while the screen is asked for', () => {
    const { view } = sheet({ starting: true })
    expect((view.getByRole('button', { name: 'Record again' }) as HTMLButtonElement).disabled).toBe(
      true,
    )
  })

  it('keeps the video ticked and fixed, other streams tickable', () => {
    const row = { detail: '', state: '' }
    const { props, view } = sheet({
      streams: [
        { ...row, stream: 'video', name: 'Video', ticked: true, fixed: true },
        { ...row, stream: 'console', name: 'Console', ticked: false, fixed: false },
      ],
    })
    const [video, consoleBox] = view.getAllByRole('checkbox') as HTMLInputElement[]
    expect(video?.checked).toBe(true)
    expect(video?.disabled).toBe(true)
    expect(consoleBox?.disabled).toBe(false)
    fireEvent.click(consoleBox!)
    expect(props.onTick).toHaveBeenCalledWith('console')
  })

  it('offers the screen setting when Record again was refused, and may record again', () => {
    const onOpenScreenSettings = vi.fn()
    const { props, view } = sheet({ onOpenScreenSettings, error: 'Permission denied' })
    expect(view.getByText('Overseer may not record the screen.')).toBeTruthy()
    fireEvent.click(view.getByRole('button', { name: 'Open settings' }))
    expect(onOpenScreenSettings).toHaveBeenCalledOnce()
    const again = view.getByRole('button', { name: 'Record again' }) as HTMLButtonElement
    expect(again.disabled).toBe(false)
    fireEvent.click(again)
    expect(props.onRecordAgain).toHaveBeenCalledOnce()
    expect(again.closest('[data-window-capture]')).toBeTruthy()
  })

  it('has no screen setting when none is offered', () => {
    const { view } = sheet()
    expect(view.queryByRole('button', { name: 'Open settings' })).toBeNull()
  })
})
