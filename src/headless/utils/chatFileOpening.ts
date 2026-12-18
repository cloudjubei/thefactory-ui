import { appNoteFileOfUrl, appNoteSourceLabel, chatAppNoteMediaOf } from 'thefactory-tools/utils'
import {
  appNoteOpensPicture,
  appNoteRows,
  appNoteShowPage,
  chatAppNotesOf,
  websitePointingSource,
} from './appNotes'
import type { AppNote, AttachmentPlace } from './appNotesTypes'
import { attachmentEarlierNotes } from './attachmentEarlierNotes'
import { attachmentFileOf, attachmentPlaceOf } from './attachmentPointing'
import type { AttachmentEarlierNotes } from './attachmentPointingTypes'
import { ATTACHMENT_POINTING_TEXT } from './attachmentPointingConstants'
import type {
  ChatAgentPage,
  ChatFileOpen,
  ChatFileRequest,
  ChatNoteOpening,
  ChatOpenedSentNote,
  ChatShownNow,
} from './chatFileOpeningTypes'
import type { ChatMessageLike } from './chatTypes'
import { NOTES_PANEL_START } from './notesPanelConstants'
import { clockOf } from './providerSignIn'
import { sentNoteFileNotes, sentNoteOpening } from './sentNoteOpening'

const placed = (place: AttachmentPlace): { place?: AttachmentPlace } =>
  Object.keys(place).length ? { place } : {}

/** When a message was sent, as the clock shows it (`10:42`); empty when it does not say. */
export function messageClock(message: Pick<ChatMessageLike, 'completedAt' | 'startedAt'>): string {
  const iso = message.completedAt ?? message.startedAt
  return iso && !Number.isNaN(Date.parse(iso)) ? clockOf(iso) : ''
}

/**
 * Opening a note of a sent message, the person's or the agent's: its file (or, for a note only its
 * picture shows, on Overseer, the app or a website, that picture) beside the chat at the note's place, with only the message's notes
 * drawn, this one flashing, and the panel pinned on them with it selected. An agent's note counts
 * the person's sent notes in `messages` on the same file. Null when there is nothing to open. Pure.
 */
export function sentNoteChatOpening(
  message: ChatMessageLike,
  noteId: string,
  messages: readonly ChatMessageLike[] = [],
): ChatNoteOpening | null {
  const personNotes =
    message.role === 'assistant'
      ? chatAppNotesOf(messages.filter((one) => one.role === 'user'))
      : []
  const opening = sentNoteOpening(message, noteId, messageClock(message), personNotes)
  if (!opening) return null
  const open = opening.open
  const attachment = attachmentFileOf(open.file, open.title)
  if (!attachment) return null
  const note = opening.notes.find((one) => one.id === noteId)
  return {
    kind: 'file',
    file: {
      attachment,
      pointing: false,
      fullScreen: false,
      ...(open.kind === 'attachment' ? placed(attachmentPlaceOf(note?.targets[0])) : {}),
      panelStart: opening.panel,
      message: {
        notes: sentNoteFileNotes(opening),
        panelNotes: opening.panelNotes,
        picture: open.kind === 'picture',
      },
      focusNoteId: noteId,
    },
  }
}

/**
 * Opening a note of the composer (`notes`, in their order): its file beside the chat at its place,
 * the note selected and shown once the file is ready; a note on a project's app or website opens
 * that page; a note only its picture shows (on Overseer, or a website no project holds) opens that
 * picture with only that note on it. Null for a missing note, or one with neither. Pure.
 */
export function composerNoteChatOpening(
  notes: readonly AppNote[],
  noteId: string,
): ChatNoteOpening | null {
  const index = notes.findIndex((one) => one.id === noteId)
  const note = notes[index]
  if (!note) return null
  const panelStart = { ...NOTES_PANEL_START, selectedNoteId: noteId }
  if (appNoteOpensPicture(note)) {
    const attachment = attachmentFileOf(
      note.screenshotFile!,
      ATTACHMENT_POINTING_TEXT.pictureOf(index + 1),
    )
    if (!attachment) return null
    const rows = appNoteRows(notes).filter((row) => row.id === noteId)
    const mine = rows.filter((row) => !row.agent)
    const agent = rows.filter((row) => row.agent)
    return {
      kind: 'file',
      file: {
        attachment,
        pointing: false,
        fullScreen: false,
        panelStart,
        message: {
          notes: { mine, agent, drawn: [note], elsewhere: 0 },
          panelNotes: { mine, agent, elsewhere: 0 },
          picture: true,
        },
        focusNoteId: noteId,
      },
    }
  }
  const page = appNoteShowPage(note)
  if (!page) return null
  if (page.kind !== 'attachment') return { kind: 'page', page, noteId }
  const attachment = attachmentFileOf(page.file, page.title)
  if (!attachment) return null
  return {
    kind: 'file',
    file: {
      attachment,
      pointing: false,
      fullScreen: false,
      ...placed(attachmentPlaceOf(note.targets[0])),
      panelStart,
      focusNoteId: noteId,
    },
  }
}

/** Whether Point at it is offered on what is open: any file of the chat, never a note's kept picture. Pure. */
export function chatFilePointable(open: ChatFileRequest | ChatFileOpen): boolean {
  return !open.message?.picture
}

/**
 * The page the agent has open beside the chat, as notes name it, for its tool rows' `pageNow`: an
 * attached file by its name while its session is on the file (`welcome-v2.html`), else the website
 * by its address (`acme.dev/pricing`); empty with none. Pure.
 */
export function agentPageNow(page: ChatAgentPage | null | undefined): string {
  if (!page?.url) return ''
  const file = appNoteFileOfUrl(page.url)
  const media = file ? chatAppNoteMediaOf(file) : undefined
  return appNoteSourceLabel(
    file && media
      ? { kind: 'attachment', file, media }
      : websitePointingSource(page.url, page.title),
  )
}

/**
 * The file open after a request to open one (`seq` new for each request): a composer note on the
 * file already open is shown there as it is; the same file asked again stays open, pointing if
 * either asked, where the request puts it; any other file, or a message's notes, opens anew. Pure.
 */
export function nextChatFile(
  current: ChatFileOpen | null,
  request: ChatFileRequest,
  seq: number,
): ChatFileOpen {
  const { focusNoteId, ...open } = request
  const focus = focusNoteId ? { focus: { noteId: focusNoteId, seq } } : {}
  const same =
    current?.attachment.file === request.attachment.file && !current.message && !request.message
  if (current && same && focusNoteId) return { ...current, ...focus }
  if (current && same)
    return {
      ...current,
      pointing: current.pointing || request.pointing,
      fullScreen: request.fullScreen,
    }
  return { ...open, key: seq, ...focus }
}

/**
 * The file open after Point at it (`seq` new for each press), at `place` where it stands now:
 * pointing starts or stops on the file as it is; once a sent message's notes were shown, it points
 * at the file's own notes instead, a new viewer where it stands, so every new mark shows. A note's
 * kept picture stays as it is: there is nothing to point at. Pure.
 */
export function pointAtChatFile(
  current: ChatFileOpen,
  place: AttachmentPlace,
  seq: number,
): ChatFileOpen {
  if (!chatFilePointable(current)) return current
  if (current.pointing || !current.message) return { ...current, pointing: !current.pointing }
  return {
    attachment: current.attachment,
    pointing: true,
    fullScreen: current.fullScreen,
    key: seq,
    ...placed(place),
    earlier: true,
  }
}

/**
 * The notes already sent on the file open, while pointing at it again from a sent note: shown
 * faded under Earlier, their marks dimmed. Nothing otherwise. Pure.
 */
export function chatFileEarlierNotes(
  open: ChatFileOpen,
  messages: readonly ChatMessageLike[],
): AttachmentEarlierNotes | undefined {
  return open.earlier ? attachmentEarlierNotes(messages, open.attachment.file) : undefined
}

/** The sent note `noteId` as opened: the file (or picture) or the page its opening shows. Pure. */
export function openedSentNoteOf(
  noteId: string,
  opening: ChatNoteOpening | null,
): ChatOpenedSentNote | null {
  if (!opening) return null
  return opening.kind === 'file'
    ? { noteId, file: opening.file.attachment.file }
    : { noteId, page: { kind: opening.page.kind, projectId: opening.page.projectId } }
}

/**
 * The sent note the chat marks as opened: while the file it opened is open, or the project page it
 * opened is beside the chat; another file, another page or website, or nothing open drops it. Pure.
 */
export function openedSentNoteId(
  opened: ChatOpenedSentNote | null,
  shown: ChatShownNow,
): string | undefined {
  if (!opened) return undefined
  const on =
    'file' in opened
      ? shown.file === opened.file
      : shown.page?.kind === opened.page.kind && shown.page.projectId === opened.page.projectId
  return on ? opened.noteId : undefined
}
