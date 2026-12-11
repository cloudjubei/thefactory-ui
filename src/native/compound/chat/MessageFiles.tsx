import { View } from 'react-native'
import { isVideoPath } from 'thefactory-tools/utils'

import { nativeSpace } from '../../../tokens/native'
import { isImageAttachment } from '../../../headless/utils/chatDrop'
import type { ChatFileSaving } from '../../../headless/utils/chatFileSaveTypes'
import type { ChatVideoAttachments } from '../../../headless/utils/videoAttachmentTypes'
import { attachmentTileOf } from '../../../headless/utils/attachmentTile'
import AttachmentFileChip from './AttachmentFileChip'
import AttachmentTile from './attachments/AttachmentTile'
import ChatVideoTile from './attachments/ChatVideoTile'
import { useChatAttachments } from './attachments/ChatAttachmentsContext'
import ChatFileSaveButton from './ChatFileSaveButton'
import ChatVideoAttachment from './ChatVideoAttachment'
import SentImageAttachment from './SentImageAttachment'
import type { NativeAttachmentImages } from './chatNativeTypes'

export interface MessageFilesProps {
  paths: readonly string[]
  /** `end` under a person's message, `start` under an agent's reply. */
  align: 'start' | 'end'
  images?: NativeAttachmentImages
  videoAttachments?: ChatVideoAttachments
  /** Files an agent showed: each offers "Save to project". */
  saving?: ChatFileSaving
}

/**
 * The files on a message, under it. Where the chat opens its files in a viewer, every file a viewer
 * shows is the one attachment tile (a tap opens it full screen; holding it offers Point at it, Full
 * screen), videos too, with their digest's poster. Elsewhere images are thumbnails, videos their
 * cards and the rest chips that open the document preview. Files an agent showed carry Save to
 * project. Native mirror of web's `MessageFiles`.
 */
export default function MessageFiles({
  paths,
  align,
  images,
  videoAttachments,
  saving,
}: MessageFilesProps) {
  const save = saving ? { saving } : {}
  const read = images ? { images } : {}
  const viewing = useChatAttachments()
  return (
    <View
      style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: nativeSpace[2],
        justifyContent: align === 'end' ? 'flex-end' : 'flex-start',
        marginTop: nativeSpace[2],
      }}
    >
      {paths.map((path, i) => {
        const key = `att-${i}-${path}`
        const tile = viewing
          ? attachmentTileOf(path, { pointing: !!viewing.pointing, removable: false })
          : null
        const attachment = tile?.attachment
        if (viewing && tile && attachment) {
          const source = images?.sourceOf(path)
          const page = tile.preview === 'pdf' ? images?.pageSourceOf?.(path, 1) : undefined
          const props = {
            tile,
            ...(source ? { imageSource: source } : {}),
            ...(page ? { pageSource: page } : {}),
            onOpen: () => viewing.onOpen(attachment),
            ...(viewing.pointing
              ? { onPointAt: () => viewing.pointing?.onPointAt(attachment) }
              : {}),
            ...(saving
              ? { actions: <ChatFileSaveButton source={path} saving={saving} variant="overlay" /> }
              : {}),
          }
          return videoAttachments && isVideoPath(path) ? (
            <ChatVideoTile key={key} {...props} chat={videoAttachments} />
          ) : (
            <AttachmentTile key={key} {...props} />
          )
        }
        if (images && isImageAttachment(path)) {
          return <SentImageAttachment key={key} path={path} images={images} {...save} />
        }
        const chip = <AttachmentFileChip key={key} path={path} {...save} {...read} />
        if (!videoAttachments || !isVideoPath(path)) return chip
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
    </View>
  )
}
