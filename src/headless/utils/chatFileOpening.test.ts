import { appNoteUrlWithFile } from 'thefactory-tools/utils'
import { describe, expect, it } from 'vitest'
import type { AppNote } from './appNotesTypes'
import { attachmentFileOf } from './attachmentPointing'
import {
  agentPageNow,
  chatFilePointable,
  composerNoteChatOpening,
  messageClock,
  nextChatFile,
  openedSentNoteId,
  openedSentNoteOf,
  chatFileEarlierNotes,
  pointAtChatFile,
  sentNoteChatOpening,
} from './chatFileOpening'
import type { ChatFileRequest } from './chatFileOpeningTypes'
import type { ChatMessageLike } from './chatTypes'
import { NOTES_PANEL_START } from './notesPanelConstants'

const DIR = '.factory/attachments/chat'
const PDF = `${DIR}/9f2c1a-pricing-spec.pdf`
const CODE = `${DIR}/77aa01-app.ts`
const VIDEO = `${DIR}/run.mp4`
const PNG = `${DIR}/checkout.png`
const BOX = { x: 10, y: 20, width: 30, height: 40, space: 'page-pt' as const }
const VIEW_BOX = { x: 1, y: 2, width: 3, height: 4, space: 'app-viewport' as const }

const pdfNote = (id: string, page = 3, author?: 'agent'): AppNote => ({
  id,
  projectId: '',
  comment: `note ${id}`,
  targets: [{ kind: 'area', rect: BOX, page }],
  source: { kind: 'attachment', file: PDF, media: 'document', title: 'pricing-spec.pdf' },
  ...(author ? { author } : {}),
})

const codeNote: AppNote = {
  id: 'c',
  projectId: 'acme',
  comment: 'this branch',
  targets: [{ kind: 'lines', startLine: 12, endLine: 18 }],
  source: { kind: 'attachment', file: CODE, media: 'document' },
}

const videoNote = (id: string, timeSec: number): AppNote => ({
  id,
  projectId: '',
  comment: `moment ${id}`,
  kind: 'mark',
  targets: [{ kind: 'moment', timeSec, rect: { ...VIEW_BOX, space: 'media-px' } }],
  source: { kind: 'attachment', file: VIDEO, media: 'video' },
})

const overseerNote: AppNote = {
  id: 'o',
  projectId: '',
  comment: 'this list',
  kind: 'pick',
  targets: [{ kind: 'element', selector: '#go', outerHtml: '<button id="go">Go</button>' }],
  source: { kind: 'overseer', path: '/stories', title: 'Stories' },
  screenshotFile: `${DIR}/o-shot.png`,
}

const websiteNote: AppNote = {
  id: 'w',
  projectId: 'acme',
  comment: 'this price',
  targets: [{ kind: 'area', rect: VIEW_BOX }],
  source: { kind: 'website', url: 'https://acme.dev/pricing' },
}

const strayWebsiteNote: AppNote = {
  id: 's',
  projectId: '',
  comment: 'signed up here',
  targets: [{ kind: 'area', rect: VIEW_BOX }],
  source: { kind: 'website', url: 'https://acme.dev/signup' },
  screenshotFile: `${DIR}/s-shot.png`,
}

const appNote: AppNote = {
  id: 'n',
  projectId: 'acme',
  comment: 'too wide',
  targets: [{ kind: 'area', rect: VIEW_BOX }],
  source: { kind: 'app', url: '/stories' },
}

const SENT_AT = '2026-12-11T10:42:00'

const sent = (notes: AppNote[], at: Partial<ChatMessageLike> = { completedAt: SENT_AT }) => ({
  role: 'user',
  content: 'see these',
  ...at,
  appNotes: notes,
})

const fileOf = (opening: ReturnType<typeof sentNoteChatOpening>): ChatFileRequest => {
  if (opening?.kind !== 'file') throw new Error('a file opens')
  return opening.file
}

describe('messageClock', () => {
  it('reads the 24-hour clock time the message was sent, else when it started', () => {
    expect(messageClock({ completedAt: SENT_AT })).toBe('10:42')
    expect(messageClock({ completedAt: '2026-12-11T21:05:00', startedAt: SENT_AT })).toBe('21:05')
    expect(messageClock({ startedAt: '2026-12-11T09:07:00' })).toBe('09:07')
  })

  it('is empty with no time, or one that is no time', () => {
    expect(messageClock({})).toBe('')
    expect(messageClock({ completedAt: 'not a time' })).toBe('')
  })
})

describe('sentNoteChatOpening', () => {
  it('opens a sent note’s file beside the chat at its place, the panel pinned on the message', () => {
    const file = fileOf(
      sentNoteChatOpening(sent([pdfNote('p1', 2), codeNote, pdfNote('p2')]), 'p2'),
    )
    expect(file).toMatchObject({
      attachment: { file: PDF, viewer: 'pages', title: 'pricing-spec.pdf' },
      pointing: false,
      fullScreen: false,
      place: { page: 3 },
      focusNoteId: 'p2',
      panelStart: {
        shown: 'pinned',
        selectedNoteId: 'p2',
        focus: { kind: 'message', author: 'person', time: '10:42' },
      },
      message: { picture: false, notes: { elsewhere: 1 } },
    })
    expect(file.message?.notes.drawn.map((note) => note.id)).toEqual(['p1', 'p2'])
    expect(file.message?.notes.mine.map((row) => row.number)).toEqual([1, 3])
    expect(file.message?.panelNotes.mine.map((row) => row.id)).toEqual(['p1', 'p2'])
  })

  it('opens a lines note at its first line and a moment at its second', () => {
    expect(fileOf(sentNoteChatOpening(sent([codeNote]), 'c'))).toMatchObject({
      attachment: { file: CODE, viewer: 'lines' },
      place: { line: 12 },
    })
    expect(fileOf(sentNoteChatOpening(sent([videoNote('v', 12.5)]), 'v')).place).toEqual({
      timeSec: 12.5,
    })
  })

  it('opens an agent’s note with the person’s sent notes on the same file counted', () => {
    const reply: ChatMessageLike = {
      role: 'assistant',
      content: 'marked',
      completedAt: '2026-12-11T10:44:00',
      appNotes: [pdfNote('a', 1, 'agent')],
    }
    const person = sent([pdfNote('p1'), codeNote, pdfNote('p2', 4)])
    const file = fileOf(sentNoteChatOpening(reply, 'a', [person, reply]))
    expect(file.panelStart?.focus).toEqual({ kind: 'message', author: 'agent', time: '10:44' })
    expect(file.message?.panelNotes).toMatchObject({ yoursOnFile: 2, mine: [] })
    expect(file.message?.notes.agent.map((row) => row.id)).toEqual(['a'])
  })

  it('counts nothing of the person’s for an agent’s note without the chat’s messages', () => {
    const reply = { role: 'assistant', content: '', appNotes: [pdfNote('a', 1, 'agent')] }
    expect(fileOf(sentNoteChatOpening(reply, 'a')).message?.panelNotes.yoursOnFile).toBe(0)
  })

  it('opens an Overseer note’s picture in the image viewer with only that note, nothing to point at', () => {
    const file = fileOf(sentNoteChatOpening(sent([pdfNote('p1'), overseerNote]), 'o'))
    expect(file).toMatchObject({
      attachment: { file: `${DIR}/o-shot.png`, viewer: 'image', title: 'Picture of note 2' },
      pointing: false,
      fullScreen: false,
      message: { picture: true },
    })
    expect(file.place).toBeUndefined()
    expect(file.message?.notes.drawn.map((note) => note.id)).toEqual(['o'])
  })

  it('opens a website note as its picture, with a project or without', () => {
    const pictured = { ...websiteNote, screenshotFile: `${DIR}/w-shot.png` }
    expect(fileOf(sentNoteChatOpening(sent([pictured]), 'w')).attachment.file).toBe(
      `${DIR}/w-shot.png`,
    )
    expect(fileOf(sentNoteChatOpening(sent([strayWebsiteNote]), 's')).attachment.file).toBe(
      `${DIR}/s-shot.png`,
    )
  })

  it('opens nothing for a note the message lacks, or a picture-only note with no picture', () => {
    expect(sentNoteChatOpening(sent([pdfNote('p1')]), 'missing')).toBeNull()
    expect(sentNoteChatOpening(sent([websiteNote]), 'w')).toBeNull()
    expect(sentNoteChatOpening(sent([appNote]), 'n')).toBeNull()
    const { screenshotFile: _gone, ...bare } = overseerNote
    expect(sentNoteChatOpening(sent([bare]), 'o')).toBeNull()
  })
})

describe('composerNoteChatOpening', () => {
  const composer = [pdfNote('p1'), videoNote('v', 7), codeNote, overseerNote, strayWebsiteNote]

  it('opens a composer note’s file beside the chat at its place, selected and shown', () => {
    expect(composerNoteChatOpening(composer, 'p1')).toEqual({
      kind: 'file',
      file: {
        attachment: attachmentFileOf(PDF, 'pricing-spec.pdf'),
        pointing: false,
        fullScreen: false,
        place: { page: 3 },
        panelStart: { ...NOTES_PANEL_START, selectedNoteId: 'p1' },
        focusNoteId: 'p1',
      },
    })
  })

  it('opens a moment at its time and lines at their first line', () => {
    expect(composerNoteChatOpening(composer, 'v')).toMatchObject({
      file: { attachment: { viewer: 'video' }, place: { timeSec: 7 } },
    })
    expect(composerNoteChatOpening(composer, 'c')).toMatchObject({
      file: { attachment: { viewer: 'lines' }, place: { line: 12 } },
    })
  })

  it('opens a note on a project’s app or website on its page', () => {
    expect(composerNoteChatOpening([appNote, websiteNote], 'w')).toEqual({
      kind: 'page',
      page: { kind: 'website', projectId: 'acme' },
      noteId: 'w',
    })
    expect(composerNoteChatOpening([appNote], 'n')).toEqual({
      kind: 'page',
      page: { kind: 'app', projectId: 'acme' },
      noteId: 'n',
    })
  })

  it('opens the picture of an Overseer note, and of a website note no project holds', () => {
    const overseer = composerNoteChatOpening(composer, 'o')
    expect(overseer).toMatchObject({
      kind: 'file',
      file: {
        attachment: { file: `${DIR}/o-shot.png`, viewer: 'image', title: 'Picture of note 4' },
        panelStart: { ...NOTES_PANEL_START, selectedNoteId: 'o' },
        focusNoteId: 'o',
        message: { picture: true, notes: { elsewhere: 0 } },
      },
    })
    const stray = fileOf(composerNoteChatOpening(composer, 's'))
    expect(stray.attachment).toMatchObject({
      file: `${DIR}/s-shot.png`,
      title: 'Picture of note 5',
    })
    expect(stray.message?.notes.drawn).toEqual([strayWebsiteNote])
    expect(stray.message?.panelNotes.mine.map((row) => row.number)).toEqual([5])
  })

  it('opens nothing for a missing note, or one with no page and no picture', () => {
    const { screenshotFile: _gone, ...bare } = strayWebsiteNote
    expect(composerNoteChatOpening([bare], 's')).toBeNull()
    expect(composerNoteChatOpening(composer, 'missing')).toBeNull()
  })
})

describe('chatFilePointable', () => {
  it('points at any file of the chat, never at a note’s kept picture', () => {
    const pdf = fileOf(sentNoteChatOpening(sent([pdfNote('p1')]), 'p1'))
    const picture = fileOf(sentNoteChatOpening(sent([overseerNote]), 'o'))
    expect(chatFilePointable(pdf)).toBe(true)
    expect(
      chatFilePointable({ attachment: pdf.attachment, pointing: true, fullScreen: true }),
    ).toBe(true)
    expect(chatFilePointable(picture)).toBe(false)
    expect(chatFilePointable({ ...picture, key: 3 })).toBe(false)
  })
})

describe('agentPageNow', () => {
  it('names a website the agent has open by its address', () => {
    expect(agentPageNow({ url: 'https://acme.dev/pricing/', title: 'Pricing' })).toBe(
      'acme.dev/pricing',
    )
    expect(agentPageNow({ url: 'http://localhost:5173/projects/acme/app', title: 'Acme' })).toBe(
      'localhost:5173/projects/acme/app',
    )
  })

  it('names an attached file the agent has open by its name, not the address it is served from', () => {
    const url = appNoteUrlWithFile(
      'http://localhost:7001/api/v1/chat-attachments/media?sig=x',
      `${DIR}/1a2b3c-welcome-v2.html`,
      { runScripts: true },
    )
    expect(agentPageNow({ url, title: 'Welcome' })).toBe('welcome-v2.html')
  })

  it('is empty when the agent has no page open', () => {
    expect(agentPageNow(null)).toBe('')
    expect(agentPageNow(undefined)).toBe('')
    expect(agentPageNow({})).toBe('')
  })
})

describe('nextChatFile', () => {
  const pdf = fileOf(composerNoteChatOpening([pdfNote('p1')], 'p1'))
  const code = fileOf(composerNoteChatOpening([codeNote], 'c'))
  const shown: ChatFileRequest = { attachment: pdf.attachment, pointing: false, fullScreen: true }
  const png = attachmentFileOf(PNG)!

  it('opens a file anew, keyed by the opening', () => {
    expect(nextChatFile(null, shown, 1)).toEqual({ ...shown, key: 1 })
  })

  it('opens a composer note’s file showing the note', () => {
    const next = nextChatFile(null, pdf, 2)
    expect(next).toMatchObject({ key: 2, place: { page: 3 }, focus: { noteId: 'p1', seq: 2 } })
    expect(next).not.toHaveProperty('focusNoteId')
  })

  it('shows a composer note on the file already open, as it is', () => {
    const open = { ...shown, pointing: true, key: 1 }
    expect(nextChatFile(open, pdf, 4)).toEqual({ ...open, focus: { noteId: 'p1', seq: 4 } })
  })

  it('keeps the file already open, pointing if either asked, where it is asked to be', () => {
    const open = { ...shown, fullScreen: false, pointing: true, place: { page: 7 }, key: 1 }
    expect(nextChatFile(open, shown, 5)).toEqual({ ...open, fullScreen: true })
    expect(nextChatFile({ ...open, pointing: false }, { ...shown, pointing: true }, 5)).toEqual({
      ...open,
      fullScreen: true,
    })
  })

  it('opens another file, or a sent message’s notes, anew', () => {
    const open = { ...shown, key: 1 }
    expect(nextChatFile(open, code, 6)).toMatchObject({ key: 6, attachment: { file: CODE } })
    expect(nextChatFile(open, { ...shown, attachment: png }, 6)).toEqual({
      ...shown,
      attachment: png,
      key: 6,
    })
    const message = fileOf(sentNoteChatOpening(sent([pdfNote('p1')]), 'p1'))
    const fromMessage = nextChatFile(open, message, 7)
    expect(fromMessage).toMatchObject({ key: 7, focus: { noteId: 'p1', seq: 7 }, message: {} })
    expect(nextChatFile(fromMessage, shown, 8)).toEqual({ ...shown, key: 8 })
  })
})

describe('pointAtChatFile', () => {
  const pdf = fileOf(composerNoteChatOpening([pdfNote('p1')], 'p1'))
  const shown = { attachment: pdf.attachment, pointing: false, fullScreen: false, key: 1 }

  it('points at the file as it is, and stops pointing as it is', () => {
    expect(pointAtChatFile(shown, { page: 2 }, 3)).toEqual({ ...shown, pointing: true })
    expect(pointAtChatFile({ ...shown, pointing: true }, { page: 2 }, 3)).toEqual(shown)
  })

  it('points at the file’s own notes once a sent message’s were shown, where it stands', () => {
    const message = fileOf(sentNoteChatOpening(sent([pdfNote('p1')]), 'p1'))
    const fromMessage = nextChatFile(null, { ...message, fullScreen: true }, 2)
    expect(pointAtChatFile(fromMessage, { page: 4 }, 5)).toEqual({
      attachment: message.attachment,
      pointing: true,
      fullScreen: true,
      key: 5,
      place: { page: 4 },
      earlier: true,
    })
    expect(pointAtChatFile(fromMessage, {}, 6)).toEqual({
      attachment: message.attachment,
      pointing: true,
      fullScreen: true,
      key: 6,
      earlier: true,
    })
  })

  it('leaves a note’s kept picture as it is: there is nothing to point at', () => {
    const picture = nextChatFile(null, fileOf(sentNoteChatOpening(sent([overseerNote]), 'o')), 2)
    expect(pointAtChatFile(picture, {}, 3)).toBe(picture)
  })
})

describe('chatFileEarlierNotes', () => {
  it('lists the file’s earlier notes only while pointing again from a sent note', () => {
    const messages = [sent([pdfNote('p1'), pdfNote('p2', 4)])]
    const message = fileOf(sentNoteChatOpening(messages[0]!, 'p1'))
    const again = pointAtChatFile(nextChatFile(null, message, 2), {}, 3)
    expect(chatFileEarlierNotes(again, messages)?.rows.map((row) => row.number)).toEqual([1, 2])
    const plain = { attachment: message.attachment, pointing: true, fullScreen: false, key: 1 }
    expect(chatFileEarlierNotes(plain, messages)).toBeUndefined()
  })
})

describe('openedSentNoteOf', () => {
  it('keeps the file a sent note opened, its own or its picture', () => {
    expect(openedSentNoteOf('p1', sentNoteChatOpening(sent([pdfNote('p1')]), 'p1'))).toEqual({
      noteId: 'p1',
      file: PDF,
    })
    expect(openedSentNoteOf('o', sentNoteChatOpening(sent([overseerNote]), 'o'))).toEqual({
      noteId: 'o',
      file: `${DIR}/o-shot.png`,
    })
  })

  it('keeps the page a note opened beside the chat', () => {
    expect(openedSentNoteOf('n', composerNoteChatOpening([appNote], 'n'))).toEqual({
      noteId: 'n',
      page: { kind: 'app', projectId: 'acme' },
    })
  })

  it('keeps nothing when nothing opened', () => {
    expect(openedSentNoteOf('w', null)).toBeNull()
  })
})

describe('openedSentNoteId', () => {
  const onFile = { noteId: 'p1', file: PDF }
  const onApp = { noteId: 'n', page: { kind: 'app', projectId: 'acme' } } as const
  const onSite = { noteId: 'w', page: { kind: 'website', projectId: 'acme' } } as const

  it('marks nothing until a sent note was opened', () => {
    expect(openedSentNoteId(null, { file: PDF })).toBeUndefined()
  })

  it('marks a note while its file is open, and not once it closes or another file opens', () => {
    expect(openedSentNoteId(onFile, { file: PDF })).toBe('p1')
    expect(openedSentNoteId(onFile, {})).toBeUndefined()
    expect(openedSentNoteId(onFile, { file: VIDEO })).toBeUndefined()
    expect(openedSentNoteId(onFile, { page: onApp.page })).toBeUndefined()
  })

  it('marks a note while its page is open beside the chat, a file over it or not', () => {
    expect(openedSentNoteId(onApp, { page: { kind: 'app', projectId: 'acme' } })).toBe('n')
    expect(openedSentNoteId(onSite, { file: PNG, page: onSite.page })).toBe('w')
  })

  it('drops a page’s mark once the page closes, or another page or website opens', () => {
    expect(openedSentNoteId(onApp, { file: PDF })).toBeUndefined()
    expect(openedSentNoteId(onApp, { page: onSite.page })).toBeUndefined()
    expect(openedSentNoteId(onApp, { page: { kind: 'app', projectId: 'web' } })).toBeUndefined()
  })
})
