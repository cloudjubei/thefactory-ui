import { useCallback, useState, type ReactNode } from 'react'
import { Linking, ScrollView, Text, View } from 'react-native'
import { useReviewEvidenceMediaUrl } from '../../../headless/hooks/useReviewEvidenceMediaUrl'
import { useSignOffAttachmentMedia } from '../../../headless/hooks/useSignOffAttachmentMedia'
import { useSignOffAttachmentText } from '../../../headless/hooks/useSignOffAttachmentText'
import { attachmentPageUri } from '../../../headless/utils/attachmentPointing'
import { attachmentTileOf } from '../../../headless/utils/attachmentTile'
import { SIGN_OFF_ATTACHMENTS_TEXT as copy } from '../../../headless/utils/signOffAttachmentsConstants'
import type { TicketUpdateCardFile } from '../../../headless/utils/ticketUpdateTypes'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import FullScreenOverlay from '../../primitives/FullScreenOverlay'
import AttachmentTile from '../chat/attachments/AttachmentTile'
import { useMediaHost } from '../chat/signoff/MediaHostContext'
import ImageViewer from '../files/ImageViewer'

export type SignOffAttachmentProps = {
  file: TicketUpdateCardFile
  /** Takes it out of the post: Remove in its callout. Left out, it is only shown. */
  onRemove?: () => void
  /** In the tile's corner, as Attach in the picker of what was filed. */
  actions?: ReactNode
  /** Attached, but nothing in the message's words speaks of it: flagged under its name. */
  uncited?: boolean
}

/**
 * One file a sign-off post goes out with, as the standard attachment tile with pointing left out:
 * a PDF shows its first page on it (its signed address with `page=1`); holding it plays a recording
 * or a sound in its callout (a press pausing it) and offers Full screen (and Remove where the host
 * takes files out); a tap opens it at once: a picture in the image viewer, a recording in the host's player, words as they are, and a
 * PDF or a sound in the device's own viewer.
 */
export default function SignOffAttachment({
  file,
  onRemove,
  actions,
  uncited = false,
}: SignOffAttachmentProps) {
  const { theme } = useNativeTheme()
  const { renderVideo } = useMediaHost()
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
  const pageUrl = kind === 'pdf' && content.url ? attachmentPageUri(content.url, 1) : undefined
  const tile = attachmentTileOf(file.name, { pointing: false, removable: !!onRemove })
  const playUrl = kind === 'video' ? videoUrl : kind === 'audio' ? content.url : undefined
  const getPlayUri = useCallback(async () => playUrl ?? null, [playUrl])

  const press = () => {
    if ((kind === 'pdf' || kind === 'audio') && content.url) {
      void Linking.openURL(content.url).catch(() => {})
      return
    }
    if (kind !== 'file') setOpen(true)
  }

  return (
    <>
      <AttachmentTile
        tile={tile}
        {...(imageUrl ? { imageSource: { uri: imageUrl } } : {})}
        {...(pageUrl ? { pageSource: { uri: pageUrl } } : {})}
        {...(playUrl ? { getPlayUri } : {})}
        onOpen={press}
        {...(onRemove ? { onRemove } : {})}
        {...(actions ? { actions } : {})}
        {...(uncited ? { warning: copy.uncited } : {})}
      />
      <FullScreenOverlay isOpen={open} onClose={() => setOpen(false)} title={file.name}>
        {kind === 'image' && imageUrl ? (
          <ImageViewer uri={imageUrl} />
        ) : kind === 'video' && videoUrl && renderVideo ? (
          <View style={{ flex: 1, justifyContent: 'center' }}>{renderVideo(videoUrl)}</View>
        ) : kind === 'text' ? (
          <ScrollView contentContainerStyle={{ padding: 16 }}>
            <Text selectable style={{ fontFamily: 'monospace', color: theme.text.primary }}>
              {text ?? ''}
            </Text>
          </ScrollView>
        ) : null}
      </FullScreenOverlay>
    </>
  )
}
