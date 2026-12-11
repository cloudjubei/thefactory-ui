import { useCallback, useMemo } from 'react'
import { useChatVideoMedia } from '../../../../headless/hooks/useChatVideoMedia'
import { useVideoDigest } from '../../../../headless/hooks/useVideoDigest'
import { attachmentTileOf } from '../../../../headless/utils/attachmentTile'
import type { ChatFileSaving } from '../../../../headless/utils/chatFileSaveTypes'
import type { ChatVideoAttachments } from '../../../../headless/utils/videoAttachmentTypes'
import { videoAttachmentView } from '../../../../headless/utils/videoAttachment'
import ChatFileSaveButton from '../ChatFileSaveButton'
import AttachmentCalloutPreview from './AttachmentCalloutPreview'
import AttachmentPageFace from './AttachmentPageFace'
import AttachmentTile from './AttachmentTile'
import type { ChatFileViewing } from './chatFileViewingTypes'
import { useFilePreviewUrl } from './useFilePreviewUrl'

export type ChatAttachmentTileProps = {
  path: string
  viewing: ChatFileViewing
  /** A viewable address for the file: an image's picture, and the callout's larger view. */
  getPreviewUrl?: (path: string) => Promise<string | null>
  /** A video's poster, when the chat knows it. */
  posterUrl?: string | null
  /** Remove, in the composer. */
  onRemove?: () => void
  /** A file an agent showed: Save to project in the callout. */
  saving?: ChatFileSaving
  /** The callout drawn open, as a showcase state shows it. */
  calloutOpen?: boolean
}

/**
 * A file of the chat as the standard tile, whatever its kind (a video too): a sent message's, or
 * the composer's (with Remove); a PDF shows its first page on the tile. Its callout shows it
 * larger, points at it beside the chat when the chat points (`ChatFileViewing.pointing`), and a
 * press, or Full screen, opens it full screen.
 */
export default function ChatAttachmentTile({
  path,
  viewing,
  getPreviewUrl,
  posterUrl,
  onRemove,
  saving,
  calloutOpen = false,
}: ChatAttachmentTileProps) {
  const pointing = viewing.pointing
  const tile = attachmentTileOf(path, { pointing: !!pointing, removable: !!onRemove })
  const picture = useFilePreviewUrl(
    path,
    tile.preview === 'image' || tile.preview === 'pdf',
    getPreviewUrl,
  )
  const attachment = tile.attachment
  const page =
    tile.preview === 'pdf' && picture ? <AttachmentPageFace url={picture} name={tile.name} /> : null
  return (
    <AttachmentTile
      tile={tile}
      pictureUrl={tile.preview === 'video' ? posterUrl : picture}
      {...(page ? { face: page } : {})}
      preview={
        tile.preview === 'image' ? undefined : (
          <AttachmentCalloutPreview
            tile={tile}
            {...(getPreviewUrl ? { getPreviewUrl } : {})}
            {...(posterUrl ? { posterUrl } : {})}
          />
        )
      }
      {...(pointing ? { pointing } : {})}
      onFullScreen={() => {
        if (attachment) viewing.onOpen(attachment)
      }}
      calloutOpen={calloutOpen}
      {...(onRemove ? { onRemove } : {})}
      {...(saving
        ? { actions: <ChatFileSaveButton source={path} saving={saving} variant="button" /> }
        : {})}
    />
  )
}

/**
 * A chat's video as the standard tile, with the poster its digest made; its callout plays it from
 * the chat's own signed address, read in ranges.
 */
export function ChatVideoTile({
  chat,
  ...props
}: Omit<ChatAttachmentTileProps, 'posterUrl'> & { chat: ChatVideoAttachments }) {
  const { digest } = useVideoDigest(chat, props.path)
  const poster = useMemo(() => videoAttachmentView(digest).poster, [digest])
  const { stillUrl, source } = useChatVideoMedia(chat, props.path, poster)
  const getPreviewUrl = useCallback(async () => (await source.video())?.url ?? null, [source])
  return <ChatAttachmentTile {...props} getPreviewUrl={getPreviewUrl} posterUrl={stillUrl} />
}
