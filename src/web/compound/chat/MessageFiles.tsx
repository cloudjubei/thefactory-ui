import { isVideoPath } from 'thefactory-tools/utils'
import { isImageAttachment } from '../../../headless/utils/chatDrop'
import type { ChatFileSaving } from '../../../headless/utils/chatFileSaveTypes'
import type { ChatVideoAttachments } from '../../../headless/utils/videoAttachmentTypes'
import { attachmentFileOf } from '../../../headless/utils/attachmentPointing'
import AttachmentFileChip from './AttachmentFileChip'
import ChatAttachmentTile, { ChatVideoTile } from './attachments/ChatAttachmentTile'
import { useChatFileViewing } from './attachments/ChatFileViewingContext'
import ChatFileSaveButton from './ChatFileSaveButton'
import ChatVideoAttachment from './ChatVideoAttachment'
import SentImageAttachment from './SentImageAttachment'

export type MessageFilesProps = {
  paths: readonly string[]
  /** `end` under a person's message, `start` under an agent's reply. */
  align: 'start' | 'end'
  keyPrefix: string
  getPreviewUrl?: (path: string) => Promise<string | null>
  videoAttachments?: ChatVideoAttachments
  /** Files an agent showed: each offers "Save to project". */
  saving?: ChatFileSaving
}

/**
 * The files on a message, under it. Where the chat opens its files (`ChatFileViewingProvider`),
 * every file a viewer opens is the standard tile, videos too (with their digest's poster), whose
 * callout points at it beside the chat; otherwise images as thumbnails, videos as their cards and
 * the rest as chips that open the document preview. Files an agent showed carry Save to project
 * on the thumbnail or poster, and in the preview.
 */
export default function MessageFiles({
  paths,
  align,
  keyPrefix,
  getPreviewUrl,
  videoAttachments,
  saving,
}: MessageFilesProps) {
  const viewing = useChatFileViewing()
  const save = saving ? { saving } : {}
  const read = getPreviewUrl ? { getPreviewUrl } : {}
  return (
    <div
      className={[
        'mt-1 flex flex-wrap gap-1',
        align === 'end' ? 'justify-end' : 'justify-start',
      ].join(' ')}
    >
      {paths.map((path, i) => {
        const key = `${keyPrefix}-att-${i}-${path}`
        const video = !!videoAttachments && isVideoPath(path)
        if (viewing && attachmentFileOf(path)) {
          const tile = { path, viewing, ...read, ...(saving ? { saving } : {}) }
          return video && videoAttachments ? (
            <ChatVideoTile key={key} {...tile} chat={videoAttachments} />
          ) : (
            <ChatAttachmentTile key={key} {...tile} />
          )
        }
        if (getPreviewUrl && isImageAttachment(path)) {
          return (
            <SentImageAttachment key={key} path={path} getPreviewUrl={getPreviewUrl} {...save} />
          )
        }
        const chip = <AttachmentFileChip key={key} path={path} {...save} {...read} />
        if (!video || !videoAttachments) return chip
        return (
          <ChatVideoAttachment
            key={key}
            path={path}
            chat={videoAttachments}
            place="sent"
            fallback={chip}
            {...(saving
              ? {
                  actions: <ChatFileSaveButton source={path} saving={saving} variant="overlay" />,
                }
              : {})}
          />
        )
      })}
    </div>
  )
}
