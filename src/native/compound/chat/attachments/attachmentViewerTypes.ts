import type { RefObject } from 'react'
import type { GestureResponderHandlers, View } from 'react-native'
import type { AttachedHtmlFrameEvent } from '../../../../headless/utils/attachedHtmlFrameTypes'
import type { AttachmentPointing } from '../../../../headless/hooks/useAttachmentPointing'
import type { AppNote } from '../../../../headless/utils/appNotesTypes'
import type {
  AttachmentFile,
  AttachmentTilePointing,
  PageRotation,
} from '../../../../headless/utils/attachmentPointingTypes'
import type { ChatMessageLike } from '../../../../headless/utils/chatTypes'
import type { PdfDocumentModel } from '../../../../headless/utils/PdfDocumentModel'

/** A picture a viewer draws: a signed address needs no headers; a host read may. */
export type AttachmentImageSource = { uri: string; headers?: Record<string, string> }

/** Where a page of a paged document is drawn from: the backend's picture of that page by default. */
export type AttachmentPageSourceOf = (page: number) => AttachmentImageSource | undefined

/** A note drawn on a file, with the badge its row gives it. */
export type AttachmentDrawnNote = {
  note: AppNote
  badge: string
  agent: boolean
  /** A note already sent, while pointing again: drawn faint. */
  dimmed?: true
}

/** What an attached HTML file's view gets from the viewer: the file's address, pointing, and where to report its frame. */
export type AttachedHtmlViewProps = {
  /** The signed address the file is served from. */
  url: string
  /** Changes to load the file again (Back to the file). */
  reloadKey: number
  pointing: AttachmentPointing
  /** The notes drawn on the page, with their badges. */
  drawn: readonly AttachmentDrawnNote[]
  /** Each load and each message of the frame, for `nextAttachedHtmlFrame`. */
  onFrameEvent: (event: AttachedHtmlFrameEvent) => void
}

/** Lines of a text document a person is choosing: the first line held, waiting for the last. */
export type AttachmentLinesHeld = { startLine: number } | null

/** A heading of a Markdown file's outline, with how many notes start under it. */
export type AttachmentOutlineCount = { text: string; level: number; line: number; notes: number }

/**
 * A file still pointed at while its viewer is away (Chat · notes went back to the composer's rows):
 * the composer says so, and Show file brings the viewer back as it was.
 */
export type AttachmentPointingAway = {
  attachment: AttachmentFile
  onShowFile: () => void
}

/**
 * What a native chat does with its files and their notes: open a file full screen, point at it
 * (left out where the host does not point: no Point at it anywhere), open a note on a sent message
 * where it was made, the place of the page the agent has open beside the chat, for its tool rows,
 * and the file pointed at while its viewer is away.
 */
export type NativeChatAttachments = {
  onOpen: (attachment: AttachmentFile) => void
  pointing?: AttachmentTilePointing
  onOpenNote?: (message: ChatMessageLike, noteId: string) => void
  /** The sent note the chat last opened: its row is marked when the chat shows again. */
  openNoteId?: string
  /** `localhost:5173/projects/…/app`: what a pointing call that names no file or address is on. */
  pageNow?: string
  /** Set while a file is pointed at and its viewer is away: the composer's Show file. */
  away?: AttachmentPointingAway
}

/** How a PDF's viewer starts, as a showcase state shows it: its zoom, its turn, a find, the outline, the tools open. */
export type AttachmentPagesStart = {
  zoom?: number
  rotation?: PageRotation
  find?: string
  outline?: boolean
  tools?: boolean
}

/**
 * A PDF's words and outline as the host reads them (a `PdfDocumentModel` over the PDF): with it, the
 * page viewer has Find, its matches drawn on the pages, and the PDF's own Outline beside Pages.
 */
export type AttachmentPdfWords = Pick<PdfDocumentModel, 'find' | 'outline'>

/** The notes' edge swipe, spread on the view that holds the file and the notes tab. */
export type NotesEdgeSwipe = {
  ref: RefObject<View | null>
  panHandlers: GestureResponderHandlers
  onLayout: (event: { nativeEvent: { layout: { width: number } } }) => void
}
