import { act, cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { AppNote } from '../../../headless/utils/appNotesTypes'
import SentAppNotes from './SentAppNotes'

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
    targets: [{ kind: 'element', selector: 'h1', outerHtml: '<h1>Billing</h1>' }],
    source: { kind: 'app', title: 'Billing' },
  },
]

const VIDEO = { kind: 'attachment' as const, file: 'a/0a1b31-run.mp4', media: 'video' as const }
const IMAGE = { kind: 'attachment' as const, file: 'a/0a1b2c-shot.png', media: 'image' as const }
const ON_FILES: AppNote[] = [
  {
    id: 'v1',
    projectId: '',
    comment: 'Spinner',
    targets: [{ kind: 'moment', timeSec: 13 }],
    source: VIDEO,
  },
  {
    id: 'i1',
    projectId: '',
    comment: 'Error',
    targets: [{ kind: 'area', rect: { x: 0, y: 0, width: 4, height: 4, space: 'media-px' } }],
    source: IMAGE,
  },
  {
    id: 'v2',
    projectId: '',
    comment: 'Toast',
    targets: [{ kind: 'moment', timeSec: 27 }],
    source: VIDEO,
  },
]

describe('SentAppNotes', () => {
  it('lists a message’s notes: number, picture, label and note', async () => {
    const getPictureUrl = vi.fn(async () => 'blob:u')
    const view = render(<SentAppNotes notes={NOTES} getPictureUrl={getPictureUrl} />)
    await act(async () => {})
    const items = view.getAllByRole('listitem')
    expect(items.map((item) => item.textContent)).toEqual([
      '1“Upgrade” button — Make it bigger',
      '2BillingHeading “Billing”',
    ])
    expect(view.container.querySelector('img')?.getAttribute('src')).toBe('blob:u')
  })

  it('groups the notes by file, each keeping the number it was made with', () => {
    const view = render(<SentAppNotes notes={ON_FILES} />)
    const groups = view.getAllByRole('group')
    expect(groups.map((group) => group.getAttribute('aria-label'))).toEqual([
      'run.mp4 · 2 notes',
      'shot.png · 1 note',
    ])
    expect(view.getAllByRole('listitem').map((item) => item.textContent?.[0])).toEqual([
      '1',
      '3',
      '2',
    ])
  })

  it('opens a note from its row', () => {
    const onOpenNote = vi.fn()
    const view = render(<SentAppNotes notes={ON_FILES} onOpenNote={onOpenNote} />)
    fireEvent.click(view.getByRole('button', { name: 'Open note 3' }))
    expect(onOpenNote).toHaveBeenCalledWith('v2')
  })

  it('marks the notes an agent made as the agent’s', () => {
    const view = render(
      <SentAppNotes notes={NOTES.map((note) => ({ ...note, author: 'agent' as const }))} />,
    )
    expect(view.getByLabelText('Agent note 1')).toBeTruthy()
    expect(view.getByLabelText('Agent note 2')).toBeTruthy()
  })

  it('marks the row of the note open beside the chat', () => {
    const view = render(<SentAppNotes notes={ON_FILES} onOpenNote={vi.fn()} openNoteId="v2" />)
    const open = view.getByRole('button', { name: 'Open note 3' })
    expect(open.getAttribute('aria-current')).toBe('true')
    expect(open.className).toContain('accent-primary')
    const other = view.getByRole('button', { name: 'Open note 1' })
    expect(other.getAttribute('aria-current')).toBeNull()
    expect(other.className).not.toContain('accent-primary')
  })
})
