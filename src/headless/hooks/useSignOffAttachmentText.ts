import { useEffect, useState } from 'react'
import { attachmentPreviewText } from '../utils/signOffAttachments'

/** A file's words, read from its content URL once there is one; none until then or when unreadable. */
export function useSignOffAttachmentText(url: string | undefined): string | undefined {
  const [text, setText] = useState<string | undefined>(undefined)
  useEffect(() => {
    setText(undefined)
    if (!url) return
    let live = true
    fetch(url)
      .then((res) => (res.ok ? res.text() : undefined))
      .then((read) => {
        if (live && read !== undefined) setText(attachmentPreviewText(read))
      })
      .catch(() => {})
    return () => {
      live = false
    }
  }, [url])
  return text
}
