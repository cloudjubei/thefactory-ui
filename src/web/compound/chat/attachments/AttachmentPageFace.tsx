import { FileTypeIcon } from '../../files/FileTypeIcon'
import AttachmentFirstPage from './AttachmentFirstPage'
import { ATTACHMENT_TILE_PAGE_WIDTH_PX } from './attachmentTileConstants'

export type AttachmentPageFaceProps = {
  /** A viewable address for the PDF. */
  url: string
  /** The file's name, for its icon where the page cannot be drawn. */
  name: string
}

/** A PDF tile's face: its first page, or its icon where the page cannot be drawn. */
export default function AttachmentPageFace({ url, name }: AttachmentPageFaceProps) {
  return (
    <AttachmentFirstPage
      url={url}
      widthPx={ATTACHMENT_TILE_PAGE_WIDTH_PX}
      fallback={<FileTypeIcon name={name} size={32} />}
      className="absolute inset-0 overflow-hidden bg-white"
      data={{ 'data-tile-face': 'page' }}
    />
  )
}
