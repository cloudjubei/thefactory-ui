import type { CompletionMessage } from 'thefactory-tools/types'
import { CHAT_APP_NOTE_ITEM_KEY } from 'thefactory-tools/constants'
import { appNoteKindLabel, notesOnItem } from 'thefactory-tools/utils'
import { appNoteRowsUnderHead } from './appNotes'
import { APP_NOTE_TEXT } from './appNotesConstants'
import type { AppNote } from './appNotesTypes'
import type { AttachmentEarlierNotes } from './attachmentPointingTypes'
import { ATTACHMENT_POINTING_TEXT } from './attachmentPointingConstants'
import type { ChatMessageLike } from './chatTypes'
import { clockOf } from './providerSignIn'

function timeOf(iso: string | undefined): string {
  return iso && !Number.isNaN(Date.parse(iso)) ? clockOf(iso) : ''
}

/**
 * Every note the chat sent on one file, for pointing at it again: each read only, numbered as its
 * message numbers it, saying whose message it is on and when (`Pick · your message 14:02`), drawn
 * dimmed under its own id so it never meets a composer note's. Pure.
 */
export function attachmentEarlierNotes(
  messages: readonly ChatMessageLike[],
  file: string,
): AttachmentEarlierNotes {
  const onItem = notesOnItem(
    messages as unknown as readonly CompletionMessage[],
    CHAT_APP_NOTE_ITEM_KEY.file(file),
  )
  const drawn: AppNote[] = onItem.map(({ note, messageId }) => ({
    ...note,
    projectId: note.projectId ?? '',
    id: ATTACHMENT_POINTING_TEXT.earlierId(messageId, note.id),
  }))
  const rows = appNoteRowsUnderHead(drawn).map((row, index) => {
    const one = onItem[index]!
    const message = messages[one.messageIndex]
    const time = timeOf(message?.completedAt ?? message?.startedAt ?? one.startedAt)
    const whose =
      one.author === 'agent'
        ? ATTACHMENT_POINTING_TEXT.agentMessageAt(time)
        : ATTACHMENT_POINTING_TEXT.yourMessageAt(time)
    return {
      ...row,
      number: one.number,
      where: APP_NOTE_TEXT.where(appNoteKindLabel(drawn[index]!), whose),
    }
  })
  return { rows, drawn }
}
