import { useCallback, useState, type ReactNode } from 'react'
import { useReviewEvidenceMediaUrl } from '../../../headless/hooks/useReviewEvidenceMediaUrl'
import { useSignOffAttachmentMedia } from '../../../headless/hooks/useSignOffAttachmentMedia'
import { useSignOffAttachmentText } from '../../../headless/hooks/useSignOffAttachmentText'
import { attachmentTileOf } from '../../../headless/utils/attachmentTile'
import { SIGN_OFF_ATTACHMENTS_TEXT as copy } from '../../../headless/utils/signOffAttachmentsConstants'
import type { TicketUpdateCardFile } from '../../../headless/utils/ticketUpdateTypes'
import { FullScreenOverlay } from '../../primitives/FullScreenOverlay'
import AttachmentCalloutPreview from '../chat/attachments/AttachmentCalloutPreview'
import AttachmentPageFace from '../chat/attachments/AttachmentPageFace'
import AttachmentTile from '../chat/attachments/AttachmentTile'
import ImageViewer from '../files/ImageViewer'
import PdfViewer from '../files/PdfViewer'

export type SignOffAttachmentProps = {
  file: TicketUpdateCardFile
  /** Takes it out of the post: Remove in its callout. Left out, it is only shown. */
  onRemove?: () => void
  /** In the tile's corner, as Attach in the picker of what was filed. */
  corner?: ReactNode
  /** Attached, but nothing in the message's words speaks of it: flagged under its name. */
  uncited?: boolean
}

/**
 * One file a sign-off post goes out with, as the standard attachment tile with pointing left out:
 * a PDF shows its first page on it; hovered, its callout shows it larger with Full screen (and
 * Remove where the host takes files out); a press opens it full screen: a picture in the image
 * viewer, a recording or a sound playing, a PDF in the PDF viewer, words as they are. Native
 * peer: `native/compound/process/SignOffAttachment`.
 */
export default function SignOffAttachment({
  file,
  onRemove,
  corner,
  uncited = false,
}: SignOffAttachmentProps) {
  const { media } = useSignOffAttachmentMedia(file.link)
  const kind = file.kind
  const needsUrl = kind === 'pdf' || kind === 'audio' || kind === 'text'
  const content = useReviewEvidenceMediaUrl(
    needsUrl ? file.projectId : undefined,
    needsUrl ? file.evidenceId : undefined,
  )
  const text = useSignOffAttachmentText(kind === 'text' ? content.url : undefined)
  const [open, setOpen] = useState(false)
  const imageUrl = media.kind === 'image' ? media.url : undefined
  const videoUrl = media.kind === 'video' ? media.source.url : undefined
  const shownUrl = videoUrl ?? content.url
  const getPreviewUrl = useCallback(async () => shownUrl ?? null, [shownUrl])
  const tile = attachmentTileOf(file.name, { pointing: false, removable: !!onRemove })

  return (
    <>
      <AttachmentTile
        tile={tile}
        {...(imageUrl ? { pictureUrl: imageUrl } : {})}
        {...(kind === 'pdf' && content.url
          ? { face: <AttachmentPageFace url={content.url} name={file.name} /> }
          : {})}
        {...(kind === 'image'
          ? {}
          : {
              preview: (
                <AttachmentCalloutPreview tile={tile} {...(shownUrl ? { getPreviewUrl } : {})} />
              ),
            })}
        onFullScreen={() => {
          if (kind !== 'file') setOpen(true)
        }}
        {...(onRemove ? { onRemove } : {})}
        {...(corner ? { corner } : {})}
        {...(uncited ? { warning: copy.uncited } : {})}
      />
      <FullScreenOverlay isOpen={open} onClose={() => setOpen(false)} title={file.name}>
        <div className="h-full min-h-0 w-full">
          {kind === 'image' && imageUrl ? (
            <ImageViewer src={imageUrl} alt={file.name} />
          ) : kind === 'video' && videoUrl ? (
            <video
              src={videoUrl}
              controls
              autoPlay
              playsInline
              className="h-full w-full bg-black object-contain"
            />
          ) : kind === 'pdf' && content.url ? (
            <PdfViewer src={content.url} title={file.name} />
          ) : kind === 'audio' && content.url ? (
            <div className="flex h-full items-center justify-center p-6">
              <audio src={content.url} controls autoPlay className="w-full max-w-xl" />
            </div>
          ) : kind === 'text' ? (
            <pre className="m-0 h-full overflow-auto whitespace-pre-wrap wrap-anywhere p-4 text-sm">
              {text ?? ''}
            </pre>
          ) : null}
        </div>
      </FullScreenOverlay>
    </>
  )
}
