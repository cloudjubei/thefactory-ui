import type { ChatContext, ChatRecordingRef } from 'thefactory-tools/types'

import type { AppNote } from './appNotesTypes'
import type { ChatListChat } from './chatListTypes'
import type { ChatRowStatus } from './chatRowStatus'
import type { ChatVideoMarkDraft } from './videoMarksTypes'

/** What the Assistant reads of a conversation — a summary or a loaded chat. */
export type AssistantChat = ChatListChat

/** What reaches the person of one conversation, at its notification level. */
export type AssistantRowStatus = Pick<
  ChatRowStatus,
  'isThinking' | 'unreadCount' | 'needsYou' | 'muted' | 'retired'
>

/** One conversation as the Assistant lists it. */
export type AssistantRow = {
  key: string
  context: ChatContext
  title: string
  /** When it last had a message, else when it began. Absent while it is being started. */
  at?: string
  /** Nobody wrote in it yet. */
  isNew: boolean
  /** A reply the person has not read. */
  fresh: boolean
  /** How many things in it wait on the person. */
  needsYou: number
  /** An agent is replying in it. */
  running: boolean
  /** Out of the list: the person archived it, or it is closed with nothing calling them back. */
  hidden: boolean
  /** The person set it to tell them nothing. */
  muted: boolean
}

/** What the Assistant's list is built from. */
export type AssistantRowsInput = {
  chats: readonly AssistantChat[]
  /** The archived view: the conversations archived from the list. */
  archived: boolean
  /** The conversation on screen — listed at the top while it is being started. */
  open?: ChatContext
  statusOf: (chat: AssistantChat) => AssistantRowStatus
}

/** What a new Assistant chat opens with, ready in its composer. */
export type AssistantSeed = {
  text?: string
  notes?: AppNote[]
  /** Attachment paths already kept in the new chat's store. */
  files?: string[]
  /** Recordings already kept in the new chat's store. */
  recordings?: ChatRecordingRef[]
  /** Moments marked on those recordings' clips, as the composer's video marks. */
  videoMarks?: ChatVideoMarkDraft[]
}

/**
 * Open a new Assistant chat with its composer seeded. `context` is the chat the
 * files and recordings were kept in; a new one when absent. Returns the chat it
 * opened.
 */
export type OpenAssistantWith = (seed: AssistantSeed, context?: ChatContext) => ChatContext
