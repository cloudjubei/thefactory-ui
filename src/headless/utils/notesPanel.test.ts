import { describe, expect, it } from 'vitest'
import type { AppNoteRow } from './appNotesTypes'
import {
  attachmentEdgeSwipeClaims,
  attachmentEdgeSwipeOpens,
  attachmentNotesPanelNotes,
  nextNotesPanel,
  notesSwipeHides,
  notesPanelView,
} from './notesPanel'
import { NOTES_PANEL_START } from './notesPanelConstants'
import type { NotesPanelInput, NotesPanelState } from './notesPanelTypes'

const row = (id: string, number: number, agent = false): AppNoteRow => ({
  id,
  number,
  label: 'Page 2, area',
  where: 'Mark · pricing-spec.pdf',
  comment: id,
  agent,
  pictureText: '',
  pictureKind: 'page',
  pictureFit: 'whole',
  showable: true,
})
const INPUT: NotesPanelInput = {
  mine: [row('p1', 1)],
  agent: [row('pa', 1, true)],
  elsewhere: 3,
  phone: false,
}

describe('nextNotesPanel', () => {
  it('reveals from the edge, hides on leave unless pinned, and pins', () => {
    const revealed = nextNotesPanel(NOTES_PANEL_START, { type: 'reveal' })
    expect(revealed.shown).toBe('revealed')
    expect(nextNotesPanel(revealed, { type: 'leave' }).shown).toBe('hidden')
    const pinned = nextNotesPanel(revealed, { type: 'togglePin' })
    expect(pinned.shown).toBe('pinned')
    expect(nextNotesPanel(pinned, { type: 'leave' })).toBe(pinned)
    expect(nextNotesPanel(pinned, { type: 'reveal' })).toBe(pinned)
    expect(nextNotesPanel(pinned, { type: 'togglePin' }).shown).toBe('revealed')
    expect(nextNotesPanel(pinned, { type: 'hide' }).shown).toBe('hidden')
    expect(nextNotesPanel(NOTES_PANEL_START, { type: 'hide' })).toBe(NOTES_PANEL_START)
    expect(nextNotesPanel(NOTES_PANEL_START, { type: 'leave' })).toBe(NOTES_PANEL_START)
  })

  it('selects a note, and opens a sent message’s notes pinned with its note selected', () => {
    const selected = nextNotesPanel(NOTES_PANEL_START, { type: 'select', noteId: 'p1' })
    expect(selected.selectedNoteId).toBe('p1')
    expect(nextNotesPanel(selected, { type: 'select', noteId: 'p1' })).toBe(selected)
    const opened = nextNotesPanel(NOTES_PANEL_START, {
      type: 'openMessage',
      author: 'person',
      time: '10:42',
      noteId: 'p2',
    })
    expect(opened).toEqual({
      shown: 'pinned',
      focus: { kind: 'message', author: 'person', time: '10:42' },
      selectedNoteId: 'p2',
    })
    expect(nextNotesPanel(opened, { type: 'showFile' }).focus).toEqual({ kind: 'file' })
  })
})

describe('notesPanelView', () => {
  it('shows the tab with the count while hidden, and every note on the file in two sections', () => {
    const view = notesPanelView(NOTES_PANEL_START, INPUT)
    expect(view.tab).toEqual({ shown: true, label: 'Notes', ariaLabel: 'Show the notes (2)' })
    expect(view.title).toBe('Notes on this file')
    expect(view.caption).toBeNull()
    expect(
      view.sections.map((section) => [section.id, section.title, section.editable, section.agent]),
    ).toEqual([
      ['yours', 'Yours · 1', true, false],
      ['agent', 'Agent · 1', false, true],
    ])
    expect(view.more).toBe('3 notes on other files, in the chat')
    expect(view.pin).toEqual({ shown: true, pressed: false, label: 'Pin the notes' })
    expect(view.hideLabel).toBe('Hide the notes')
  })

  it('lists the notes already sent faded under Earlier, read only, outside the count', () => {
    const view = notesPanelView(NOTES_PANEL_START, {
      ...INPUT,
      agent: [],
      earlier: [row('e1', 1), row('e2', 2, true)],
    })
    expect(
      view.sections.map((section) => [
        section.id,
        section.title,
        section.editable,
        !!section.faded,
      ]),
    ).toEqual([
      ['yours', 'Yours · 1', true, false],
      ['earlier', 'Earlier · 2', false, true],
    ])
    expect(view.count).toBe(1)
    const onlyEarlier = notesPanelView(NOTES_PANEL_START, {
      mine: [],
      agent: [],
      elsewhere: 0,
      phone: false,
      earlier: [row('e1', 1)],
    })
    expect(onlyEarlier.empty).toBeNull()
  })

  it('lays the pages a recording visited between the rows of each section', () => {
    const moment = (id: string, timeSec: number) => ({
      id,
      projectId: '',
      comment: '',
      targets: [{ kind: 'moment' as const, timeSec }],
    })
    const view = notesPanelView(NOTES_PANEL_START, {
      ...INPUT,
      agent: [],
      mine: [row('m1', 1)],
      pages: {
        visited: [
          { timeSec: 0, url: 'https://acme.com/', title: 'Home' },
          { timeSec: 31, url: 'https://acme.com/pricing', title: 'Pricing' },
        ],
        notes: [moment('m1', 41)],
      },
    })
    expect(
      view.sections[0]?.entries?.map((entry) =>
        entry.kind === 'page' ? entry.name : entry.row.id,
      ),
    ).toEqual(['Home', 'Pricing', 'm1'])
    expect(notesPanelView(NOTES_PANEL_START, INPUT).sections[0]?.entries).toBeUndefined()
  })

  it('says when a file has no notes, and nothing of other files when there are none', () => {
    const view = notesPanelView(NOTES_PANEL_START, {
      mine: [],
      agent: [],
      elsewhere: 0,
      phone: false,
    })
    expect(view.sections).toEqual([])
    expect(view.empty).toBe('No notes on this file yet.')
    expect(view.more).toBeNull()
    expect(notesPanelView(NOTES_PANEL_START, { ...INPUT, elsewhere: 1 }).more).toBe(
      '1 note on another file, in the chat',
    )
  })

  it('lists a person’s sent message’s notes read only, with the message and what else it holds', () => {
    const state: NotesPanelState = {
      shown: 'pinned',
      focus: { kind: 'message', author: 'person', time: '10:42' },
      selectedNoteId: 'p1',
    }
    const view = notesPanelView(state, INPUT)
    expect([view.title, view.caption, view.selectedNoteId]).toEqual([
      'Notes from this message',
      'Your message, 10:42',
      'p1',
    ])
    expect(view.sections.map((section) => [section.id, section.editable])).toEqual([
      ['sent', false],
    ])
    expect(view.more).toBe('This message has 3 more notes, on other files')
    expect(view.pin).toEqual({ shown: true, pressed: true, label: 'Unpin the notes' })
    expect(view.tab.shown).toBe(false)
    expect(notesPanelView(state, { ...INPUT, elsewhere: 1 }).more).toBe(
      'This message has 1 more note, on another file',
    )
  })

  it('lists an agent message’s notes in the agent’s section, pointing to the person’s own', () => {
    const state: NotesPanelState = {
      shown: 'pinned',
      focus: { kind: 'message', author: 'agent', time: '10:44' },
      selectedNoteId: 'pa',
    }
    const view = notesPanelView(state, { ...INPUT, yoursOnFile: 1 })
    expect(view.caption).toBe('Agent’s message, 10:44')
    expect(view.sections.map((section) => section.id)).toEqual(['agent'])
    expect(view.more).toBe('Your notes on this file: open them from your message')
    expect(notesPanelView(state, INPUT).more).toBeNull()
  })

  it('has no pin on a phone, where a pinned panel slides over', () => {
    const view = notesPanelView(
      { ...NOTES_PANEL_START, shown: 'pinned' },
      { ...INPUT, phone: true },
    )
    expect(view.shown).toBe('revealed')
    expect(view.pin.shown).toBe(false)
  })
})

describe('attachmentNotesPanelNotes', () => {
  const VIDEO = '.factory/attachments/c/browser-recording.webm'
  const file = {
    file: VIDEO,
    media: 'video' as const,
    title: 'Recording',
    viewer: 'video' as const,
    preview: 'video' as const,
  }
  const moment = {
    id: 'm1',
    projectId: '',
    comment: '',
    targets: [{ kind: 'moment' as const, timeSec: 4 }],
  }
  const fileNotes = {
    mine: [row('m1', 1)],
    agent: [],
    drawn: [moment],
    elsewhere: 2,
    earlier: { rows: [row('e1', 1)], drawn: [] },
  }

  it('lists the file’s notes, those already sent, and the pages a recording visited', () => {
    const visited = [{ timeSec: 0, url: 'https://acme.com/' }]
    expect(attachmentNotesPanelNotes(fileNotes, { ...file, pagesVisited: visited })).toEqual({
      mine: fileNotes.mine,
      agent: [],
      elsewhere: 2,
      earlier: fileNotes.earlier.rows,
      pages: { visited, notes: [moment] },
    })
    expect(attachmentNotesPanelNotes({ ...fileNotes, earlier: undefined }, file)).toEqual({
      mine: fileNotes.mine,
      agent: [],
      elsewhere: 2,
    })
  })

  it('keeps a sent message’s own panel notes, with the pages visited', () => {
    const visited = [{ timeSec: 0, url: 'https://acme.com/' }]
    const message = { mine: [row('s1', 1)], agent: [], elsewhere: 0 }
    expect(
      attachmentNotesPanelNotes(fileNotes, { ...file, pagesVisited: visited }, message),
    ).toEqual({ ...message, pages: { visited, notes: [moment] } })
  })
})

describe('attachmentEdgeSwipeClaims', () => {
  it('takes a move that starts at the right edge and goes left more than up or down', () => {
    expect(attachmentEdgeSwipeClaims(380, -12, 3, 390)).toBe(true)
  })

  it('leaves a tap, a short move, a scroll, a move right, one from inside, or no width', () => {
    expect(attachmentEdgeSwipeClaims(380, 0, 0, 390)).toBe(false)
    expect(attachmentEdgeSwipeClaims(380, -6, 0, 390)).toBe(false)
    expect(attachmentEdgeSwipeClaims(380, -12, 20, 390)).toBe(false)
    expect(attachmentEdgeSwipeClaims(380, 12, 0, 390)).toBe(false)
    expect(attachmentEdgeSwipeClaims(200, -40, 0, 390)).toBe(false)
    expect(attachmentEdgeSwipeClaims(0, -40, 0, 0)).toBe(false)
  })
})

describe('attachmentEdgeSwipeOpens', () => {
  it('opens on a long enough leftward swipe from the right edge', () => {
    expect(attachmentEdgeSwipeOpens(380, -60, 390)).toBe(true)
  })

  it('stays shut when the swipe starts away from the edge, is short, goes right, or has no width', () => {
    expect(attachmentEdgeSwipeOpens(200, -120, 390)).toBe(false)
    expect(attachmentEdgeSwipeOpens(385, -20, 390)).toBe(false)
    expect(attachmentEdgeSwipeOpens(385, 60, 390)).toBe(false)
    expect(attachmentEdgeSwipeOpens(0, -60, 0)).toBe(false)
  })
})

describe('notesSwipeHides', () => {
  it('hides the slid-over notes on a swipe right, far enough and more across than down', () => {
    expect(notesSwipeHides(60, 5)).toBe(true)
    expect(notesSwipeHides(20, 0)).toBe(false)
    expect(notesSwipeHides(-80, 0)).toBe(false)
    expect(notesSwipeHides(60, 90)).toBe(false)
  })
})
