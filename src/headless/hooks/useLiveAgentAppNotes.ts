import { useEffect, useMemo, useRef, useState } from 'react'
import { getChatContextKey } from 'thefactory-tools/utils'
import { useOptionalApi } from '../api/ApiContext'
import type { ChatContext } from '../api/generated'
import { appNoteChangeFor, liveAgentAppNotes, withAppNoteChange } from '../utils/appNoteChanges'
import { APP_NOTE_CHANGED_EVENT, APP_NOTE_NO_LIVE_CHANGES } from '../utils/appNotesConstants'
import type { AppNote, AppNotePage, AppNoteSocket, LiveAgentAppNotes } from '../utils/appNotesTypes'

export type UseLiveAgentAppNotesOptions = {
  /** The chat whose agent's notes these are: a project, group or Overseer chat. */
  context: ChatContext
  /** The notes on the agent's stored replies: `agentAppNotesOf(messages)`. */
  agentNotes: readonly AppNote[]
  /** The agent showed a note, with the page beside the chat that still shows it when one does. */
  onShown?: (id: string, page?: AppNotePage) => void
  /** Defaults to the app's socket. */
  socket?: AppNoteSocket
}

/**
 * The chat agent's notes as they are now: those on its stored replies, with what `chats:app-note`
 * said since (added, changed, removed) laid over them, and `onShown` for a note it showed, naming
 * its page in whichever of the chat's projects it is. Starts again for another chat.
 */
export function useLiveAgentAppNotes({
  context,
  agentNotes,
  onShown,
  socket,
}: UseLiveAgentAppNotesOptions): readonly AppNote[] {
  const app = useOptionalApi()
  const usedSocket = socket ?? app?.ws
  const chatKey = getChatContextKey(context)
  const [live, setLive] = useState<{ chatKey: string; notes: LiveAgentAppNotes }>({
    chatKey,
    notes: APP_NOTE_NO_LIVE_CHANGES,
  })
  const shown = useRef(onShown)
  shown.current = onShown

  useEffect(() => {
    if (!usedSocket) return
    return usedSocket.on(APP_NOTE_CHANGED_EVENT, (data: unknown) => {
      const change = appNoteChangeFor(data, chatKey)
      if (!change) return
      if (change.action === 'shown') {
        if (change.page) shown.current?.(change.note.id, change.page)
        else shown.current?.(change.note.id)
        return
      }
      setLive((current) => ({
        chatKey,
        notes: withAppNoteChange(
          current.chatKey === chatKey ? current.notes : APP_NOTE_NO_LIVE_CHANGES,
          change,
        ),
      }))
    })
  }, [usedSocket, chatKey])

  const notes = live.chatKey === chatKey ? live.notes : APP_NOTE_NO_LIVE_CHANGES
  return useMemo(() => liveAgentAppNotes(agentNotes, notes), [agentNotes, notes])
}
