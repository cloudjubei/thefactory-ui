import { useCallback } from 'react'
import type { AttachmentPointing } from '../../../../headless/hooks/useAttachmentPointing'
import {
  attachmentNoteTicks,
  attachmentPageNoteCount,
} from '../../../../headless/utils/attachmentPointing'
import type { AttachmentWhereInput } from '../../../../headless/utils/attachmentPointingTypes'
import PdfPageViewer from '../../files/PdfPageViewer'
import type { PdfPagesLoader, PdfPageViewerStart } from '../../files/pdfPageViewerTypes'
import AttachmentMarkLayer from './AttachmentMarkLayer'

export type AttachmentPagesBodyProps = {
  pointing: AttachmentPointing
  url: string
  where: string
  onWhere: (input: AttachmentWhereInput) => void
  /** The Pages (or Outline) sidebar, shown at first. */
  sidebar: boolean
  load: PdfPagesLoader
  start?: PdfPageViewerStart
}

/**
 * A PDF attached in the chat in the page viewer, the same pages for reading and pointing: each page
 * carries its notes and Mark or Capture over it, the thumbnails count each page's notes, ticks by
 * the scrollbar show where they are, and the page in view is the place a note is made on.
 */
export default function AttachmentPagesBody({
  pointing,
  url,
  where,
  onWhere,
  sidebar,
  load,
  start,
}: AttachmentPagesBodyProps) {
  const { place, setPlace, notes } = pointing
  const onPage = useCallback(
    (at: number, of: number) => {
      if (of) onWhere({ page: { at, of } })
      if (place.page !== at) setPlace({ ...place, page: at })
    },
    [place, setPlace, onWhere],
  )
  return (
    <PdfPageViewer
      url={url}
      title={pointing.attachment.title}
      load={load}
      sidebar={sidebar}
      {...(start ? { start } : {})}
      {...(place.page !== undefined ? { page: place.page } : {})}
      onPage={onPage}
      noteCount={(at) => attachmentPageNoteCount(notes.drawn, at)}
      ticksOf={(pageHeights) => attachmentNoteTicks(notes.drawn, { pageHeights })}
      pageOverlay={(at, shown) => (
        <AttachmentMarkLayer pointing={pointing} shown={shown} place={{ page: at }} where={where} />
      )}
    />
  )
}
