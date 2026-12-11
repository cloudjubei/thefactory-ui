import {
  createChatMediaUrl,
  readChatDocumentText,
  type ChatContext,
  type CreateChatMediaUrlResponse,
} from './generated'
import type { PdfDocumentText } from '../utils/pdfDocumentTypes'

/** A chat file's signed address and size, with a PDF's page sizes in points or a text file's line count. */
export type ChatAttachmentMedia = CreateChatMediaUrlResponse

/** Asks for a chat file's signed address (`POST /chat-attachments/media-url`). */
export async function readChatAttachmentMedia(
  context: ChatContext,
  path: string,
): Promise<ChatAttachmentMedia> {
  const { data } = await createChatMediaUrl({ body: { context, path }, throwOnError: true })
  return data
}

/** Asks for a chat PDF's text runs and outline (`POST /chat-attachments/document-text`). */
export async function readChatDocumentTextOf(
  context: ChatContext,
  path: string,
): Promise<PdfDocumentText> {
  const { data } = await readChatDocumentText({ body: { context, path }, throwOnError: true })
  return {
    pages: data.pages,
    outline: data.outline.map(({ title, level, page }) => ({
      title,
      level,
      page: typeof page === 'number' ? page : null,
    })),
  }
}
