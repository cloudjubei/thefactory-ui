import { getChatContextKey } from 'thefactory-tools/utils'
import {
  computeChatRowStatus,
  useAppSettings,
  useChats,
  usePendingAsksByChat,
} from '../../../headless'
import type { ChatContext } from '../../../headless/api'
import { chatNotifyLevel } from '../../../headless/utils/chatNotify'
import { useChatsSeen } from '../notifications/chatsSeen'

/** A run's chat has news for the person — a reply or an ask they have not seen — by the chat list's own rule. */
export function useRunChatUnread(context: ChatContext | undefined): boolean {
  const { getChat } = useChats()
  const { settings } = useAppSettings()
  const seen = useChatsSeen()
  const pendingAsksByChat = usePendingAsksByChat()
  if (!context) return false
  const contextKey = getChatContextKey(context)
  const chat = getChat(context)
  return computeChatRowStatus({
    context,
    contextKey,
    chat,
    isSending: false,
    seen,
    pendingAsks: pendingAsksByChat.get(contextKey) ?? 0,
    level: chatNotifyLevel(chat ?? { context }, settings.notifications.chatNotifyLevels),
  }).isUnread
}
