import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { AppNote } from '../../../../headless/utils/appNotesTypes'
import { attachmentFileNotes } from '../../../../headless/utils/attachmentPointing'
import { notesPanelView } from '../../../../headless/utils/notesPanel'
import { NOTES_PANEL_START } from '../../../../headless/utils/notesPanelConstants'
import type { NotesPanelShown } from '../../../../headless/utils/notesPanelTypes'
import AttachmentNotesPanel, { type AttachmentNotesPanelProps } from './AttachmentNotesPanel'

afterEach(cleanup)

const FILE = '.factory/attachments/d/0a1b2d-pricing-spec.pdf'
const source = {
  kind: 'attachment' as const,
  file: FILE,
  media: 'document' as const,
  title: 'pricing-spec.pdf',
}
const MINE: AppNote = {
  id: 'p1',
  projectId: '',
  comment: 'Annual $120 here',
  targets: [
    { kind: 'area', page: 2, rect: { x: 1, y: 1, width: 10, height: 10, space: 'page-pt' } },
  ],
  source,
  kind: 'mark',
}
const AGENT: AppNote = { ...MINE, id: 'pa', comment: '$144 here', author: 'agent' }
const OTHER: AppNote = {
  ...MINE,
  id: 'x',
  source: { kind: 'attachment', file: 'other.png', media: 'image', title: 'other.png' },
  targets: [{ kind: 'area', rect: { x: 1, y: 1, width: 4, height: 4, space: 'media-px' } }],
}

type Props = Omit<AttachmentNotesPanelProps, 'slot'>

function setup(shown: NotesPanelShown, overrides: Partial<Props> = {}) {
  const composer = [MINE, OTHER]
  const notes = attachmentFileNotes(composer, [[AGENT]], FILE)
  const view = notesPanelView(
    { ...NOTES_PANEL_START, shown },
    { mine: notes.mine, agent: notes.agent, elsewhere: notes.elsewhere, phone: false },
  )
  const actions = {
    reveal: vi.fn(),
    hide: vi.fn(),
    leave: vi.fn(),
    togglePin: vi.fn(),
    select: vi.fn(),
  }
  const onChangeNotes = vi.fn()
  const onShowNote = vi.fn()
  const props: Props = {
    view,
    panel: actions,
    notes: composer,
    onChangeNotes,
    onShowNote,
    ...overrides,
  }
  return { props, actions, onChangeNotes, onShowNote }
}

describe('AttachmentNotesPanel', () => {
  it('stays behind its edge tab with the count while hidden, and the tab reveals it', () => {
    const { props, actions } = setup('hidden')
    render(<AttachmentNotesPanel {...props} slot="over" />)
    const tab = screen.getByRole('button', { name: 'Show the notes (2)' })
    expect(tab.textContent).toContain('Notes')
    expect(tab.textContent).toContain('2')
    expect(screen.queryByRole('complementary')).toBeNull()
    fireEvent.click(tab)
    expect(actions.reveal).toHaveBeenCalled()
  })

  it('reveals when the pointer comes near the edge', () => {
    const { props, actions } = setup('hidden')
    const { container } = render(<AttachmentNotesPanel {...props} slot="over" />)
    fireEvent.mouseEnter(container.querySelector('[data-notes-edge]')!)
    expect(actions.reveal).toHaveBeenCalled()
  })

  it('slides over the file when revealed, listing Yours and Agent, and slides away when left', () => {
    const { props, actions } = setup('revealed')
    render(<AttachmentNotesPanel {...props} slot="over" />)
    const panel = screen.getByRole('complementary', { name: 'Notes on this file' })
    expect(panel.textContent).toContain('Notes on this file · 2')
    expect(within(panel).getByText('Yours · 1')).toBeTruthy()
    expect(within(panel).getByText('Agent · 1')).toBeTruthy()
    expect(panel.textContent).toContain('1 note on another file, in the chat')
    fireEvent.mouseLeave(panel)
    expect(actions.leave).toHaveBeenCalled()
  })

  it('draws nothing in the side slot unless pinned, and nothing over the file once pinned', () => {
    const revealed = setup('revealed')
    const { container, rerender } = render(<AttachmentNotesPanel {...revealed.props} slot="side" />)
    expect(container.innerHTML).toBe('')
    const pinned = setup('pinned')
    rerender(<AttachmentNotesPanel {...pinned.props} slot="over" />)
    expect(container.innerHTML).toBe('')
    rerender(<AttachmentNotesPanel {...pinned.props} slot="side" />)
    const pin = screen.getByRole('button', { name: 'Unpin the notes' })
    expect(pin.getAttribute('aria-pressed')).toBe('true')
    fireEvent.click(pin)
    expect(pinned.actions.togglePin).toHaveBeenCalled()
  })

  it('edits and removes the person’s own notes, never the agent’s', () => {
    const { props, onChangeNotes } = setup('pinned')
    render(<AttachmentNotesPanel {...props} slot="side" />)
    fireEvent.change(screen.getByLabelText('Note 1 for the agent'), {
      target: { value: 'Annual $120 on page 2' },
    })
    expect(onChangeNotes).toHaveBeenLastCalledWith([
      { ...MINE, comment: 'Annual $120 on page 2' },
      OTHER,
    ])
    fireEvent.click(screen.getByRole('button', { name: 'Remove note 1' }))
    expect(onChangeNotes).toHaveBeenLastCalledWith([OTHER])
    expect(screen.getAllByRole('button', { name: /Remove note/ })).toHaveLength(1)
    expect(screen.getByText('$144 here')).toBeTruthy()
  })

  it('shows a note on the file and selects it', () => {
    const { props, onShowNote, actions } = setup('pinned')
    render(<AttachmentNotesPanel {...props} slot="side" />)
    fireEvent.click(screen.getAllByRole('button', { name: 'Show it' })[1]!)
    expect(onShowNote).toHaveBeenCalledWith('pa')
    expect(actions.select).toHaveBeenCalledWith('pa')
  })

  it('marks the selected note and says when there are none', () => {
    const { props } = setup('pinned')
    const view = { ...props.view, selectedNoteId: 'pa' }
    const { container, rerender } = render(
      <AttachmentNotesPanel {...props} view={view} slot="side" />,
    )
    expect(container.querySelector('[data-selected="true"]')?.textContent).toContain('$144 here')
    const empty = notesPanelView(
      { ...NOTES_PANEL_START, shown: 'pinned' },
      { mine: [], agent: [], elsewhere: 0, phone: false },
    )
    rerender(<AttachmentNotesPanel {...props} view={empty} slot="side" />)
    expect(screen.getByText('No notes on this file yet.')).toBeTruthy()
  })

  it('reads only when the host gives no way to change the notes', () => {
    const { props } = setup('pinned', { onChangeNotes: undefined })
    render(<AttachmentNotesPanel {...props} slot="side" />)
    expect(screen.queryByRole('button', { name: /Remove note/ })).toBeNull()
    expect(screen.queryByLabelText('Note 1 for the agent')).toBeNull()
    expect(screen.getByText('Annual $120 here')).toBeTruthy()
  })

  it('on a phone: a swipe in from the edge shows the notes; a tap on the file or a swipe back hides them', () => {
    const hidden = setup('hidden')
    const { container, rerender } = render(
      <div style={{ width: 390 }}>
        <AttachmentNotesPanel {...hidden.props} slot="over" phone />
      </div>,
    )
    const edge = container.querySelector<HTMLElement>('[data-notes-edge]')!
    vi.spyOn(edge.parentElement!, 'getBoundingClientRect').mockReturnValue({
      left: 0,
      top: 0,
      width: 390,
      height: 700,
    } as DOMRect)
    fireEvent.touchStart(edge, { touches: [{ clientX: 385, clientY: 300 }] })
    fireEvent.touchEnd(edge, { changedTouches: [{ clientX: 300, clientY: 305 }] })
    expect(hidden.actions.reveal).toHaveBeenCalledTimes(1)

    const revealed = setup('revealed')
    rerender(
      <div style={{ width: 390 }}>
        <AttachmentNotesPanel {...revealed.props} slot="over" phone />
      </div>,
    )
    const panel = screen.getByRole('complementary', { name: 'Notes on this file' })
    fireEvent.mouseLeave(panel)
    expect(revealed.actions.leave).not.toHaveBeenCalled()
    fireEvent.touchStart(panel, { touches: [{ clientX: 100, clientY: 300 }] })
    fireEvent.touchEnd(panel, { changedTouches: [{ clientX: 200, clientY: 310 }] })
    expect(revealed.actions.hide).toHaveBeenCalledTimes(1)
    fireEvent.click(container.querySelector('[data-notes-scrim]')!)
    expect(revealed.actions.hide).toHaveBeenCalledTimes(2)
  })
})
