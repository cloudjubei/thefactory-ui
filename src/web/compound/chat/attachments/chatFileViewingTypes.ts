import type {
  AttachmentFile,
  AttachmentTilePointing,
} from '../../../../headless/utils/attachmentPointingTypes'
import type { ChatMessageLike } from '../../../../headless/utils/chatTypes'

/**
 * How a chat's host opens its files and their notes (`ChatFileViewingProvider`). Given, every file
 * of the chat shows as the standard tile; left out, files show as before and notes only read.
 * Native peer: `NativeChatAttachments`, the same shape.
 */
export type ChatFileViewing = {
  /** Opens a file full screen: a press on its tile, or its callout's Full screen. */
  onOpen: (attachment: AttachmentFile) => void
  /** Point at it, in every tile's callout: opens the file beside the chat, pointing. Left out, no Point at it anywhere. */
  pointing?: AttachmentTilePointing
  /** Opens a sent note: its file at its place, or its picture (`sentNoteOpening`). Left out, notes only read. */
  onOpenNote?: (message: ChatMessageLike, noteId: string) => void
  /** The sent note open beside the chat: its row is marked. */
  openNoteId?: string
  /** The place of the page the agent has open beside the chat, as notes name it, for its tool rows. */
  pageNow?: string
}
