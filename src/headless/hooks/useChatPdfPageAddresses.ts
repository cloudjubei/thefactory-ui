import { useCallback, useEffect, useRef, useState } from 'react'
import { getChatContextKey } from 'thefactory-tools/utils'
import { readChatAttachmentMedia } from '../api/attachmentMediaApi'
import type { ChatContext } from '../api/generated'
import { attachmentMediaOn, attachmentPageUri } from '../utils/attachmentPointing'
import {
  CHAT_PDF_PAGE_HOLD_MIN_MS,
  CHAT_PDF_PAGE_RENEW_MS,
} from '../utils/attachmentPointingConstants'

type Signed = { url: string; until: number }

/** A PDF page's picture as a tile draws it: its signed address, needing no headers. */
export type ChatPdfPageAddressOf = (path: string, page: number) => { uri: string } | undefined

/**
 * Where a chat's PDF tiles read their pages from: each PDF's signed address (`media-url`, asked
 * once per file and again shortly before it runs out, held a while whatever the device's clock
 * says) with `page=N`, on the backend at `apiBaseUrl`. Nothing until it is signed, or for a file
 * that cannot be; the tile shows its icon meanwhile and its page once the answer is in.
 */
export function useChatPdfPageAddresses(
  context: ChatContext,
  apiBaseUrl: string | null,
): ChatPdfPageAddressOf {
  const chatKey = getChatContextKey(context)
  const contextRef = useRef(context)
  contextRef.current = context
  const [signed, setSigned] = useState<{ key: string; files: Record<string, Signed> }>({
    key: chatKey,
    files: {},
  })
  const asked = useRef<{ key: string; files: Set<string> }>({ key: chatKey, files: new Set() })
  if (asked.current.key !== chatKey) asked.current = { key: chatKey, files: new Set() }
  const files = signed.key === chatKey ? signed.files : {}
  const live = useRef(true)
  useEffect(() => {
    live.current = true
    return () => {
      live.current = false
    }
  }, [])

  return useCallback(
    (path: string, page: number) => {
      const held = files[path]
      const fresh = held && held.until - Date.now() > CHAT_PDF_PAGE_RENEW_MS
      const pending = asked.current.files
      if (!fresh && !pending.has(path)) {
        pending.add(path)
        const key = chatKey
        void readChatAttachmentMedia(contextRef.current, path).then(
          (media) => {
            if (!live.current) return
            const url = attachmentMediaOn(media, apiBaseUrl).url
            if (asked.current.key === key) asked.current.files.delete(path)
            const now = Date.now()
            const until = Math.max(Date.parse(media.expiresAt), now + CHAT_PDF_PAGE_HOLD_MIN_MS)
            setSigned((held) => ({
              key,
              files: {
                ...(held.key === key ? held.files : {}),
                [path]: { url, until },
              },
            }))
          },
          () => {},
        )
      }
      return held ? { uri: attachmentPageUri(held.url, page) } : undefined
    },
    [files, chatKey, apiBaseUrl],
  )
}
