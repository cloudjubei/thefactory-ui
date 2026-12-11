import { useMemo, useState, type ReactNode } from 'react'
import { attachmentDisplayName } from 'thefactory-tools/utils'

import {
  useChatVideoMedia,
  useVideoDigest,
  useVideoTimeline,
  videoAttachmentView,
  videoTimelineMarksOf,
  videoTimelineView,
  type ChatVideoAttachments,
} from '../../../headless'
import SentVideoAttachment from './SentVideoAttachment'
import VideoAttachmentCard from './VideoAttachmentCard'

export interface ChatVideoAttachmentProps {
  path: string
  chat: ChatVideoAttachments
  /** `composer` — the card with a way off; `sent` — the poster. */
  place: 'composer' | 'sent'
  onRemove?: () => void
  /** Shown instead when the chat holds no such video, as for a project file sent by name. */
  fallback: ReactNode
  /** Buttons always shown in the poster's corner, as Save to project — `sent` only. */
  actions?: ReactNode
}

/**
 * A chat's video bound to its path: its chip follows the digest wherever it is shown. Its timeline
 * is read once it is opened, with the chat's notes on its moments under the rows they fall in.
 */
export default function ChatVideoAttachment({
  path,
  chat,
  place,
  onRemove,
  fallback,
  actions,
}: ChatVideoAttachmentProps) {
  const { digest, missing } = useVideoDigest(chat, path)
  const view = useMemo(() => videoAttachmentView(digest), [digest])
  const { stillUrl, source } = useChatVideoMedia(chat, path, view.poster)
  const [timelineOpen, setTimelineOpen] = useState(false)
  const timeline = useVideoTimeline(chat, path, timelineOpen)
  const { sentNotes, composerNotes } = chat
  const timelineShown = useMemo(
    () =>
      videoTimelineView(
        timeline,
        place === 'sent' ? videoTimelineMarksOf(path, sentNotes, composerNotes) : undefined,
      ),
    [timeline, place, path, sentNotes, composerNotes],
  )
  const name = attachmentDisplayName(path)
  if (missing) return <>{fallback}</>
  const poster = stillUrl ? { uri: stillUrl } : undefined
  const setup = chat.onOpenSetup ? { onOpenSetup: chat.onOpenSetup } : {}
  if (place === 'sent') {
    return (
      <SentVideoAttachment
        name={name}
        view={view}
        poster={poster}
        source={source}
        {...setup}
        {...(actions ? { actions } : {})}
        timeline={timelineShown}
        timelineOpen={timelineOpen}
        onTimelineOpenChange={setTimelineOpen}
      />
    )
  }
  return (
    <VideoAttachmentCard
      name={name}
      view={view}
      poster={poster}
      {...(onRemove ? { onRemove } : {})}
      {...setup}
      {...(actions ? { actions } : {})}
    />
  )
}
