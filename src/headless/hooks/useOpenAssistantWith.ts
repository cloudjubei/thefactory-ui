import { useCallback, useRef } from 'react'
import { newGlobalChatContext } from 'thefactory-tools/utils'
import type { ChatContext } from '../api'
import { useChats } from '../contexts/createChatsContext'
import { seedChatDraft } from '../utils/chatDraft'
import type { OpenAssistantWith } from '../utils/assistantTypes'

/**
 * Open a new Assistant (`GENERAL`) chat with its composer already holding the
 * seed: the draft is written before `navigate` runs, so the chat opens with it.
 * Each client passes how it navigates to a chat.
 */
export function useOpenAssistantWith(navigate: (context: ChatContext) => void): OpenAssistantWith {
  const { updateDraftState } = useChats()
  const navigateRef = useRef(navigate)
  navigateRef.current = navigate
  return useCallback<OpenAssistantWith>(
    (seed, context = newGlobalChatContext()) => {
      updateDraftState(context, (prev) => seedChatDraft(prev, seed))
      navigateRef.current(context)
      return context
    },
    [updateDraftState],
  )
}
