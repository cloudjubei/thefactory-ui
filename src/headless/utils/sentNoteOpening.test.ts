import { describe, expect, it } from 'vitest'
import type { AppNote } from './appNotesTypes'
import { sentNoteFileNotes, sentNoteOpening } from './sentNoteOpening'

const PDF = '.factory/attachments/c/pricing-spec.pdf'
const pdf = (id: string, page: number): AppNote => ({
  id,
  projectId: '',
  comment: id,
  targets: [{ kind: 'area', page, rect: { x: 1, y: 1, width: 5, height: 5, space: 'page-pt' } }],
  source: { kind: 'attachment', file: PDF, media: 'document', title: 'pricing-spec.pdf' },
})
const overseer: AppNote = {
  id: 'o',
  projectId: '',
  comment: 'Long titles are cut off',
  targets: [{ kind: 'element', selector: '#t', outerHtml: '<h1>Point at attached files…</h1>' }],
  source: { kind: 'overseer', path: '/stories', title: 'Stories' },
  screenshotFile: '.factory/attachments/c/note.png',
}
const video: AppNote = {
  id: 'v',
  projectId: '',
  comment: 'Spinner',
  targets: [{ kind: 'moment', timeSec: 13 }],
  source: { kind: 'attachment', file: '.factory/attachments/c/run.mp4', media: 'video' },
}
const MESSAGE = { role: 'user', appNotes: [overseer, pdf('p', 2), video, pdf('q', 3)] }

describe('sentNoteOpening', () => {
  it('opens a file note at its place with only that message’s notes on the file, pinned and selected', () => {
    expect(sentNoteOpening(MESSAGE, 'p', '10:42')).toEqual({
      open: {
        kind: 'attachment',
        projectId: '',
        file: PDF,
        media: 'document',
        title: 'pricing-spec.pdf',
        page: 2,
      },
      notes: [pdf('p', 2), pdf('q', 3)],
      noteId: 'p',
      panel: {
        shown: 'pinned',
        focus: { kind: 'message', author: 'person', time: '10:42' },
        selectedNoteId: 'p',
      },
      panelNotes: {
        mine: [
          expect.objectContaining({ id: 'p', number: 2 }),
          expect.objectContaining({ id: 'q', number: 4 }),
        ],
        agent: [],
        elsewhere: 2,
      },
      elsewhere: 2,
    })
    expect(sentNoteOpening(MESSAGE, 'v', '10:42')?.open).toMatchObject({
      kind: 'attachment',
      timeSec: 13,
    })
  })

  it('opens an Overseer or app note’s picture in the image viewer, named by its number', () => {
    expect(sentNoteOpening(MESSAGE, 'o', '10:42')).toMatchObject({
      open: {
        kind: 'picture',
        file: '.factory/attachments/c/note.png',
        title: 'Picture of note 1',
      },
      notes: [overseer],
      panelNotes: { mine: [expect.objectContaining({ id: 'o', number: 1 })], elsewhere: 3 },
      elsewhere: 3,
    })
    const bare = { ...overseer, screenshotFile: undefined }
    delete bare.screenshotFile
    expect(sentNoteOpening({ role: 'user', appNotes: [bare] }, 'o', '10:42')).toBeNull()
  })

  it('opens an agent’s note the same way, in the agent’s panel', () => {
    const opened = sentNoteOpening(
      { role: 'assistant', appNotes: [{ ...pdf('a', 3), author: 'agent' }] },
      'a',
      '10:44',
    )
    expect(opened?.panel.focus).toEqual({ kind: 'message', author: 'agent', time: '10:44' })
    expect(opened?.panelNotes).toEqual({
      mine: [],
      agent: [expect.objectContaining({ id: 'a', number: 1, agent: true })],
      elsewhere: 0,
      yoursOnFile: 0,
    })
  })

  it('keeps each note’s number from the whole message: a group reading 2 opens with badge 2', () => {
    const pick: AppNote = { ...overseer, id: 'pick' }
    const opened = sentNoteOpening({ role: 'user', appNotes: [pick, pdf('p', 1)] }, 'p', '10:42')
    expect(opened?.panelNotes.mine.map((row) => row.number)).toEqual([2])
  })

  it('says how many of the person’s own notes are on the file an agent note opens', () => {
    const opened = sentNoteOpening(
      { role: 'assistant', appNotes: [{ ...pdf('a', 3), author: 'agent' }] },
      'a',
      '10:44',
      [pdf('p', 2), video, pdf('q', 1)],
    )
    expect(opened?.panelNotes.yoursOnFile).toBe(2)
  })

  it('draws only the opened note on its own picture, keeping the page’s other notes in the panel', () => {
    const second: AppNote = {
      ...overseer,
      id: 'o2',
      screenshotFile: '.factory/attachments/c/o2.png',
    }
    const opened = sentNoteOpening({ role: 'user', appNotes: [overseer, second] }, 'o2', '10:42')
    expect(opened).toMatchObject({
      open: { kind: 'picture', file: '.factory/attachments/c/o2.png', title: 'Picture of note 2' },
      notes: [second],
    })
    expect(opened?.panelNotes.mine.map((row) => row.id)).toEqual(['o', 'o2'])
  })

  it('opens a website note with no project as its picture, since no project shows it', () => {
    const left: AppNote = {
      id: 'w',
      projectId: '',
      comment: 'Signup button overlaps',
      targets: [{ kind: 'element', selector: '#b', outerHtml: '<button/>' }],
      source: { kind: 'website', url: 'https://acme.dev/signup' },
      screenshotFile: '.factory/attachments/c/w.png',
    }
    expect(sentNoteOpening({ role: 'user', appNotes: [left] }, 'w', '10:42')?.open).toEqual({
      kind: 'picture',
      file: '.factory/attachments/c/w.png',
      title: 'Picture of note 1',
    })
    const bare = { ...left }
    delete bare.screenshotFile
    expect(sentNoteOpening({ role: 'user', appNotes: [bare] }, 'w', '10:42')).toBeNull()
  })

  it('opens a project’s website note as its picture too, as its page may have changed since', () => {
    const site: AppNote = {
      id: 'w',
      projectId: 'p',
      comment: '',
      targets: [{ kind: 'element', selector: '#a', outerHtml: '<a/>' }],
      source: { kind: 'website', url: 'https://acme.dev/' },
      screenshotFile: '.factory/attachments/c/w.png',
    }
    expect(sentNoteOpening({ role: 'user', appNotes: [site] }, 'w', '1:00')).toMatchObject({
      open: { kind: 'picture', file: '.factory/attachments/c/w.png', title: 'Picture of note 1' },
      notes: [site],
      panel: { shown: 'pinned', selectedNoteId: 'w' },
    })
    const bare = { ...site }
    delete bare.screenshotFile
    expect(sentNoteOpening({ role: 'user', appNotes: [bare] }, 'w', '1:00')).toBeNull()
  })

  it('opens nothing for a note the message does not hold', () => {
    expect(sentNoteOpening(MESSAGE, 'nope', '10:42')).toBeNull()
    expect(sentNoteOpening({ role: 'user' }, 'p', '10:42')).toBeNull()
  })

  it('gives the message’s notes on the file as the viewer draws and numbers them, never the composer’s', () => {
    const opening = sentNoteOpening(MESSAGE, 'q', '10:42')!
    expect(sentNoteFileNotes(opening)).toEqual({
      mine: opening.panelNotes.mine,
      agent: [],
      drawn: [pdf('p', 2), pdf('q', 3)],
      elsewhere: 2,
    })
    const reply = { role: 'assistant', appNotes: [{ ...pdf('a', 1), author: 'agent' as const }] }
    const agent = sentNoteOpening(reply, 'a', '10:43')!
    expect(sentNoteFileNotes(agent)).toMatchObject({
      mine: [],
      agent: [expect.objectContaining({ id: 'a', number: 1, agent: true })],
      elsewhere: 0,
    })
  })
})
