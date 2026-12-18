import { cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  attachmentFileNotes,
  attachmentFileOf,
} from '../../../../headless/utils/attachmentPointing'
import type { AppNote } from '../../../../headless/utils/appNotesTypes'
import { notesPanelView } from '../../../../headless/utils/notesPanel'
import { NOTES_PANEL_START } from '../../../../headless/utils/notesPanelConstants'
import type { NotesPanelShown } from '../../../../headless/utils/notesPanelTypes'
import AttachmentNotesPanel from './AttachmentNotesPanel'
import { NOTES_TAB_WIDTH } from './attachmentViewerConstants'
import { attachmentPanResponders } from './attachmentTestMocks'

vi.mock(
  'react-native',
  async () => (await import('./attachmentTestMocks')).attachmentReactNativeMock,
)
vi.mock('../../../hooks/useNativeTheme', async () => {
  const tokens = await import('../../../../tokens/native')
  return {
    useNativeTheme: () => ({ theme: tokens.nativeLightTheme, status: tokens.nativeLightStatus }),
  }
})
vi.mock('../../../icons', () => ({
  IconChevronLeft: () => null,
  IconClose: () => null,
  IconEye: () => null,
  IconPin: () => null,
}))

afterEach(() => {
  cleanup()
  attachmentPanResponders.length = 0
})

const FILE = attachmentFileOf('.factory/attachments/7f/0a1b2c-checkout-error.png')!
const SOURCE = {
  kind: 'attachment' as const,
  file: FILE.file,
  media: FILE.media,
  title: FILE.title,
}
const area = (id: string, comment: string, author?: 'agent'): AppNote => ({
  id,
  projectId: '',
  comment,
  kind: 'mark',
  targets: [{ kind: 'area', rect: { x: 1, y: 1, width: 10, height: 10, space: 'media-px' } }],
  source: SOURCE,
  ...(author ? { author } : {}),
})
const MINE = [area('m', 'This banner covers the Pay button')]
const AGENT = [area('a', 'Pay stays enabled', 'agent')]

function viewOf(shown: NotesPanelShown, mine = MINE, agent = AGENT) {
  const notes = attachmentFileNotes(mine, [agent], FILE.file)
  return notesPanelView(
    { ...NOTES_PANEL_START, shown },
    { mine: notes.mine, agent: notes.agent, elsewhere: 3, phone: true },
  )
}

describe('native AttachmentNotesPanel', () => {
  it('waits behind its edge tab with the count, and the tab slides it in', () => {
    const reveal = vi.fn()
    const view = render(
      <AttachmentNotesPanel
        view={viewOf('hidden')}
        onReveal={reveal}
        onHide={vi.fn()}
        onSelect={vi.fn()}
        onShowNote={vi.fn()}
      />,
    )
    expect(view.queryByText('This banner covers the Pay button')).toBeNull()
    fireEvent.click(view.getByLabelText('Show the notes (2)'))
    expect(reveal).toHaveBeenCalledTimes(1)
  })

  it('hidden, keeps to its own column at the edge: nothing of it lies over the file', () => {
    const view = render(
      <AttachmentNotesPanel
        view={viewOf('hidden')}
        onReveal={vi.fn()}
        onHide={vi.fn()}
        onSelect={vi.fn()}
        onShowNote={vi.fn()}
      />,
    )
    const column = view.getByTestId('notes-tab-column')
    expect(column.getAttribute('data-position')).toBeNull()
    expect(column.getAttribute('data-width')).toBe(String(NOTES_TAB_WIDTH))
    expect(view.container.querySelectorAll('[data-position="absolute"]')).toHaveLength(0)
    expect(
      attachmentPanResponders.some((config) => config.onStartShouldSetPanResponder?.() === true),
    ).toBe(false)
  })

  it('hidden with no tab to show, takes no room at all', () => {
    const view = render(
      <AttachmentNotesPanel
        view={{ ...viewOf('hidden'), tab: { ...viewOf('hidden').tab, shown: false } }}
        onReveal={vi.fn()}
        onHide={vi.fn()}
        onSelect={vi.fn()}
        onShowNote={vi.fn()}
      />,
    )
    expect(view.container.innerHTML).toBe('')
  })

  it('lists yours, editable and removable, then the agent’s, read only, and what is elsewhere', () => {
    const change = vi.fn()
    const show = vi.fn()
    const view = render(
      <AttachmentNotesPanel
        view={viewOf('revealed')}
        onReveal={vi.fn()}
        onHide={vi.fn()}
        onSelect={vi.fn()}
        onShowNote={show}
        notes={MINE}
        onChangeNotes={change}
      />,
    )
    expect(view.getByText('Notes on this file · 2')).toBeTruthy()
    expect(view.getByText('Yours · 1')).toBeTruthy()
    expect(view.getByText('Agent · 1')).toBeTruthy()
    expect(view.getByText('3 notes on other files, in the chat')).toBeTruthy()
    expect(view.queryByLabelText('Pin the notes')).toBeNull()
    fireEvent.change(view.getByLabelText('Note 1 for the agent'), { target: { value: 'Moved' } })
    expect(change).toHaveBeenLastCalledWith([{ ...MINE[0], comment: 'Moved' }])
    expect(view.getByText('Pay stays enabled')).toBeTruthy()
    expect(view.getAllByLabelText('Remove note 1')).toHaveLength(1)
    fireEvent.click(view.getAllByLabelText('Show it on the page')[1]!)
    expect(show).toHaveBeenCalledWith('a')
    fireEvent.click(view.getByLabelText('Remove note 1'))
    expect(change).toHaveBeenLastCalledWith([])
  })

  it('puts whose message and when an earlier note is from on a line of its own', () => {
    const notes = attachmentFileNotes(MINE, [AGENT], FILE.file)
    const earlier = {
      ...notes.mine[0]!,
      id: 'e',
      label: '“Start free trial”',
      where: 'Pick · your message 14:02',
    }
    const panel = notesPanelView(
      { ...NOTES_PANEL_START, shown: 'revealed' },
      { mine: notes.mine, agent: notes.agent, elsewhere: 0, phone: true, earlier: [earlier] },
    )
    const view = render(
      <AttachmentNotesPanel
        view={panel}
        onReveal={vi.fn()}
        onHide={vi.fn()}
        onSelect={vi.fn()}
        onShowNote={vi.fn()}
      />,
    )
    const line = view.getByTestId('app-note-where-line')
    expect(line.textContent).toBe('Pick · your message 14:02')
  })

  it('says so when the file has no notes yet', () => {
    const view = render(
      <AttachmentNotesPanel
        view={viewOf('revealed', [], [])}
        onReveal={vi.fn()}
        onHide={vi.fn()}
        onSelect={vi.fn()}
        onShowNote={vi.fn()}
      />,
    )
    expect(view.getByText('No notes on this file yet.')).toBeTruthy()
  })

  it('hides at Hide or a tap on the file', () => {
    const hide = vi.fn()
    const view = render(
      <AttachmentNotesPanel
        view={viewOf('revealed')}
        onReveal={vi.fn()}
        onHide={hide}
        onSelect={vi.fn()}
        onShowNote={vi.fn()}
      />,
    )
    for (const button of view.getAllByLabelText('Hide the notes')) fireEvent.click(button)
    expect(hide).toHaveBeenCalledTimes(2)
  })
})
