import { act, cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { AppNote } from '../../../headless/utils/appNotesTypes'
import AppNoteRows from './AppNoteRows'

afterEach(cleanup)

const NOTES: AppNote[] = [
  {
    id: 'a',
    projectId: 'p',
    comment: 'Make it bigger',
    targets: [{ kind: 'element', selector: '#u', outerHtml: '<button>Upgrade</button>' }],
    source: { kind: 'app', title: 'Billing' },
    screenshotFile: '.factory/attachments/u.png',
  },
  {
    id: 'b',
    projectId: 'p',
    comment: '',
    targets: [{ kind: 'area', rect: { x: 0, y: 0, width: 5, height: 5, space: 'app-viewport' } }],
    source: { kind: 'app', title: 'Billing' },
  },
]

describe('AppNoteRows', () => {
  it('shows each note as a row: number, picture, label, where, its note', async () => {
    const getPictureUrl = vi.fn(async () => 'blob:upgrade')
    const view = render(<AppNoteRows notes={NOTES} getPictureUrl={getPictureUrl} />)
    expect(view.getByText('2 notes for the agent')).toBeTruthy()
    expect(view.getByText('“Upgrade” button')).toBeTruthy()
    expect(view.getByText('Pick · Billing')).toBeTruthy()
    expect(view.getByText('Area on Billing')).toBeTruthy()
    expect(view.getByText('Mark · Billing')).toBeTruthy()
    expect((view.getByLabelText('Note 1 for the agent') as HTMLTextAreaElement).value).toBe(
      'Make it bigger',
    )
    await act(async () => {})
    expect(getPictureUrl).toHaveBeenCalledExactlyOnceWith('.factory/attachments/u.png')
    expect(view.container.querySelector('img')?.getAttribute('src')).toBe('blob:upgrade')
    expect(view.queryByLabelText('Remove note 1')).toBeNull()
    expect(view.queryByLabelText('Show it on the page')).toBeNull()
  })

  it('edits and removes a note by its id', () => {
    const change = vi.fn()
    const view = render(<AppNoteRows notes={NOTES} onChangeNotes={change} />)
    fireEvent.change(view.getByLabelText('Note 2 for the agent'), {
      target: { value: 'Too tight' },
    })
    expect(change).toHaveBeenLastCalledWith([NOTES[0], { ...NOTES[1], comment: 'Too tight' }])
    fireEvent.click(view.getByLabelText('Remove note 1'))
    expect(change).toHaveBeenLastCalledWith([NOTES[1]])
  })

  it('shows a note on the page and links the row under the pointer', () => {
    const show = vi.fn()
    const link = vi.fn()
    const view = render(
      <AppNoteRows notes={NOTES} onShowNote={show} onLinkNote={link} linkedNoteId="b" />,
    )
    fireEvent.click(view.getAllByLabelText('Show it on the page')[0]!)
    expect(show).toHaveBeenCalledExactlyOnceWith('a')
    const rows = view.getAllByRole('listitem')
    fireEvent.mouseEnter(rows[0]!)
    expect(link).toHaveBeenLastCalledWith('a')
    fireEvent.mouseLeave(rows[0]!)
    expect(link).toHaveBeenLastCalledWith(null)
    expect(rows[1]!.getAttribute('data-linked')).toBe('true')
    expect(rows[0]!.getAttribute('data-linked')).toBe('false')
  })

  it('offers no Show on page for a note on Overseer itself', () => {
    const overseer: AppNote = {
      id: 'o',
      projectId: '',
      comment: '',
      targets: [{ kind: 'element', selector: '#s', outerHtml: '<button>Save</button>' }],
      source: { kind: 'overseer', path: '/stories', title: 'Stories' },
    }
    const view = render(<AppNoteRows notes={[NOTES[0]!, overseer]} onShowNote={vi.fn()} />)
    expect(view.getAllByLabelText('Show it on the page')).toHaveLength(1)
  })

  it('collapses to one line with a chevron and opens again', () => {
    const view = render(<AppNoteRows notes={NOTES} />)
    const toggle = view.getByLabelText('Collapse notes')
    expect(toggle.getAttribute('aria-expanded')).toBe('true')
    fireEvent.click(toggle)
    expect(view.queryByLabelText('Note 1 for the agent')).toBeNull()
    expect(view.getByText('1. “Upgrade” button · 2. Area on Billing')).toBeTruthy()
    fireEvent.click(view.getByLabelText('Expand notes'))
    expect(view.getByLabelText('Note 1 for the agent')).toBeTruthy()
  })

  it('leaves pictures off when the option is off, and marks an agent’s note', () => {
    const agent: AppNote = { ...NOTES[1]!, id: 'c', author: 'agent' }
    const view = render(<AppNoteRows notes={[NOTES[0]!, agent]} pictures={false} />)
    expect(view.container.querySelector('[data-picture]')).toBeNull()
    expect(view.getByLabelText('Agent note 2')).toBeTruthy()
  })

  it('shows nothing without notes', () => {
    const view = render(<AppNoteRows notes={[]} />)
    expect(view.container.innerHTML).toBe('')
  })

  it('lays the note box out on its own full-width line when the list is narrow', () => {
    const view = render(<AppNoteRows notes={NOTES} onChangeNotes={vi.fn()} />)
    const row = view.getAllByRole('listitem')[0]!
    const note = view.getByLabelText('Note 1 for the agent')
    expect(note.parentElement).toBe(row)
    expect(note.className).toContain('[grid-area:note]')
    expect(row.className).toContain(
      "@max-[420px]:[grid-template-areas:'num_pic_head_act'_'note_note_note_note']",
    )
    expect(row.parentElement!.className).toContain('@container')
  })

  it('without pictures, keeps the same lines with no picture column', () => {
    const view = render(<AppNoteRows notes={NOTES} pictures={false} />)
    expect(view.getAllByRole('listitem')[0]!.className).toContain(
      "@max-[420px]:[grid-template-areas:'num_head_act'_'note_note_note']",
    )
  })
})
