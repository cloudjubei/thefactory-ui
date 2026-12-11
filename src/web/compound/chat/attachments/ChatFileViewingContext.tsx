import { createContext, useContext, type ReactNode } from 'react'
import type { ChatFileViewing } from './chatFileViewingTypes'

const ChatFileViewingContext = createContext<ChatFileViewing | null>(null)

/**
 * Hands a chat's rows, composer and tool rows how the host opens its files and their notes. Native
 * peer: `native/compound/chat/attachments/ChatAttachmentsContext`.
 */
export function ChatFileViewingProvider({
  value,
  children,
}: {
  value: ChatFileViewing | null
  children: ReactNode
}) {
  return <ChatFileViewingContext.Provider value={value}>{children}</ChatFileViewingContext.Provider>
}

/** The chat's {@link ChatFileViewing}; null where the host opens no viewer. */
export function useChatFileViewing(): ChatFileViewing | null {
  return useContext(ChatFileViewingContext)
}
