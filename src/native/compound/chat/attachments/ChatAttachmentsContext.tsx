import { createContext, useContext, type ReactNode } from 'react'
import type { NativeChatAttachments } from './attachmentViewerTypes'

const ChatAttachmentsContext = createContext<NativeChatAttachments | null>(null)

/** Hands a chat's rows and composer what the chat does with its files and their notes. */
export function ChatAttachmentsProvider({
  value,
  children,
}: {
  value: NativeChatAttachments | null
  children: ReactNode
}) {
  return <ChatAttachmentsContext.Provider value={value}>{children}</ChatAttachmentsContext.Provider>
}

/** The chat's {@link NativeChatAttachments}; null where the host opens no viewer. */
export function useChatAttachments(): NativeChatAttachments | null {
  return useContext(ChatAttachmentsContext)
}
