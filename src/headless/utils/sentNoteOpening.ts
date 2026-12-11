import { appNoteGroups } from './appNoteGroups'
import { appNoteShowPage } from './appNotes'
import type { AppNote } from './appNotesTypes'
import { ATTACHMENT_POINTING_TEXT } from './attachmentPointingConstants'
import type { AttachmentFileNotes } from './attachmentPointingTypes'
import type { ChatMessageLike } from './chatTypes'
import type { NotesPanelNotes } from './notesPanelTypes'
import type { SentNoteOpening } from './sentNoteOpeningTypes'

function hasOnlyItsPicture(note: AppNote): boolean {
  return note.source?.kind !== 'attachment'
}

function onFileOf(notes: readonly AppNote[], file: string | undefined): number {
  if (!file) return 0
  return notes.filter((note) => note.source?.kind === 'attachment' && note.source.file === file)
    .length
}

/**
 * Opening a note on a sent message, the person's or the agent's: its file beside the chat at its
 * place, or, for a note only its picture still shows (on Overseer, the app or a website, whose
 * pages may have changed since), its picture in the image viewer with only that note drawn; the message's notes on the
 * file drawn, the note flashing, and the panel pinned on that message's notes with the note
 * selected, each keeping the number the message gave it. `time` is when the message was sent, as
 * shown; `personNotes` are the person's sent notes in the chat, for an agent's message to say how
 * many of them are on the same file. Null when the message has no such note, or it has nothing
 * left to open. Pure.
 */
export function sentNoteOpening(
  message: Pick<ChatMessageLike, 'role' | 'appNotes'>,
  noteId: string,
  time: string,
  personNotes: readonly AppNote[] = [],
): SentNoteOpening | null {
  const notes = message.appNotes ?? []
  const group = appNoteGroups(notes).find((one) => one.rows.some((row) => row.id === noteId))
  const index = notes.findIndex((note) => note.id === noteId)
  const note = notes[index]
  if (!group || !note) return null
  const onIt = notes.filter((one) => group.rows.some((row) => row.id === one.id))
  const author = message.role === 'assistant' ? 'agent' : 'person'
  const elsewhere = notes.length - onIt.length
  const panelNotes: NotesPanelNotes =
    author === 'agent'
      ? { mine: [], agent: group.rows, elsewhere, yoursOnFile: onFileOf(personNotes, group.file) }
      : { mine: group.rows, agent: [], elsewhere }
  const base = {
    noteId,
    panel: {
      shown: 'pinned' as const,
      focus: { kind: 'message' as const, author: author as 'person' | 'agent', time },
      selectedNoteId: noteId,
    },
    panelNotes,
    elsewhere,
  }
  if (hasOnlyItsPicture(note)) {
    if (!note.screenshotFile) return null
    return {
      ...base,
      notes: [note],
      open: {
        kind: 'picture',
        file: note.screenshotFile,
        title: ATTACHMENT_POINTING_TEXT.pictureOf(index + 1),
      },
    }
  }
  const page = appNoteShowPage(note)
  return page?.kind === 'attachment' ? { ...base, notes: onIt, open: page } : null
}

/**
 * A sent note's opening as a file's viewer draws it (`useAttachmentPointing`'s `messageNotes`): the
 * message's notes on the file, each with the number the message gave it, in place of the
 * composer's and the agent's, so nothing of the message is ever copied into the composer. Pure.
 */
export function sentNoteFileNotes(
  opening: Pick<SentNoteOpening, 'notes' | 'panelNotes' | 'elsewhere'>,
): AttachmentFileNotes {
  return {
    mine: opening.panelNotes.mine,
    agent: opening.panelNotes.agent,
    drawn: opening.notes,
    elsewhere: opening.elsewhere,
  }
}
