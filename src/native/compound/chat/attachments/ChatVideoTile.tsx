import { useCallback, useMemo } from 'react'
import { useChatVideoMedia } from '../../../../headless/hooks/useChatVideoMedia'
import { useVideoDigest } from '../../../../headless/hooks/useVideoDigest'
import { videoAttachmentView } from '../../../../headless/utils/videoAttachment'
import type { ChatVideoAttachments } from '../../../../headless/utils/videoAttachmentTypes'
import AttachmentTile, { type AttachmentTileProps } from './AttachmentTile'

export type ChatVideoTileProps = Omit<AttachmentTileProps, 'posterUrl' | 'getPlayUri'> & {
  chat: ChatVideoAttachments
}

/**
 * A chat's video as the standard tile, with the poster its digest made; its callout plays it from
 * the chat's own signed address. Native mirror of web's.
 */
export default function ChatVideoTile({ chat, ...props }: ChatVideoTileProps) {
  const path = props.tile.path
  const { digest } = useVideoDigest(chat, path)
  const poster = useMemo(() => videoAttachmentView(digest).poster, [digest])
  const { stillUrl, source } = useChatVideoMedia(chat, path, poster)
  const getPlayUri = useCallback(async () => (await source.video())?.url ?? null, [source])
  return <AttachmentTile {...props} posterUrl={stillUrl} getPlayUri={getPlayUri} />
}
