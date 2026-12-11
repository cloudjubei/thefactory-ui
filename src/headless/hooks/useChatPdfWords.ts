import { useEffect, useMemo, useState } from 'react'
import { getChatContextKey } from 'thefactory-tools/utils'
import { readChatDocumentTextOf } from '../api/attachmentMediaApi'
import type { ChatContext } from '../api/generated'
import { PdfDocumentTextModel } from '../utils/PdfDocumentTextModel'
import type { PdfDocumentText } from '../utils/pdfDocumentTypes'

/**
 * A chat PDF's words and outline as the backend read them, for a viewer that shows its pages as
 * pictures: Find and Outline once they are read, none while reading or when they cannot be. `on`
 * is false for any file that is no PDF; `fixed` stands in for the backend (scenes).
 */
export function useChatPdfWords(
  context: ChatContext,
  path: string,
  on: boolean,
  fixed?: PdfDocumentText,
): PdfDocumentTextModel | undefined {
  const chatKey = getChatContextKey(context)
  const [read, setRead] = useState<{ key: string; text: PdfDocumentText } | null>(null)
  const key = `${chatKey}\n${path}`

  useEffect(() => {
    if (!on || fixed) return
    let live = true
    readChatDocumentTextOf(context, path).then(
      (text) => {
        if (live) setRead({ key, text })
      },
      () => {},
    )
    return () => {
      live = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, on, fixed])

  const text = fixed ?? (read?.key === key ? read.text : undefined)
  return useMemo(() => (on && text ? new PdfDocumentTextModel(text) : undefined), [on, text])
}
