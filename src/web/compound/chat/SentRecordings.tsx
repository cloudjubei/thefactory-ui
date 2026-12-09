import type { ChatRecordingRef, VideoMarkedMoment } from 'thefactory-tools/types'
import type { ChatVideoAttachments } from '../../../headless'
import { useProjectsOptional } from '../../../headless/contexts/ProjectsContext'
import { recordingSentLine, sentRecordingTitle } from '../../../headless/utils/chatRecordingView'
import { CHAT_RECORDING_TEXT } from '../../../headless/utils/chatRecordingViewConstants'
import { IconVideo } from '../../icons'
import ChatVideoAttachment from './ChatVideoAttachment'

export type SentRecordingsProps = {
  recordings: readonly ChatRecordingRef[]
  /** The moments the message marked: those on a recording's clip show under its card. */
  videoMarks?: VideoMarkedMoment[]
  /** Where the chat's clips play from. Absent, a recording shows its heading and line only. */
  videoAttachments?: ChatVideoAttachments
  /** `end` under a person's message, `start` under an agent's reply. */
  align?: 'start' | 'end'
}

/**
 * The recordings a message carried, under it: each clip's card with its length and play, the
 * moments marked on it with their notes, then what was recorded, about which project, and one
 * line naming what stayed in the recording and what went in the message.
 */
export default function SentRecordings({
  recordings,
  videoMarks,
  videoAttachments,
  align = 'end',
}: SentRecordingsProps) {
  const projects = useProjectsOptional()?.allProjects
  return (
    <ul
      aria-label={CHAT_RECORDING_TEXT.recordingsOnMessage}
      className={`mt-1 flex max-w-full flex-col gap-1.5 ${align === 'end' ? 'items-end' : 'items-start'}`}
    >
      {recordings.map((ref) => {
        const line = recordingSentLine(ref)
        const caption = (
          <div className="flex min-w-0 flex-col gap-0.5 px-1 text-[11px] leading-[15px]">
            <span className="flex min-w-0 items-center gap-1.5 font-medium text-(--text-primary)">
              {ref.clip && videoAttachments ? null : (
                <IconVideo className="h-3.5 w-3.5 shrink-0 text-(--text-muted)" />
              )}
              <span className="min-w-0 break-words">{sentRecordingTitle(ref, projects)}</span>
            </span>
            {line ? <span className="text-(--text-secondary)">{line}</span> : null}
          </div>
        )
        return (
          <li
            key={ref.bundle}
            className={`flex w-fit max-w-full flex-col gap-1 ${align === 'end' ? 'items-end' : 'items-start'}`}
          >
            {ref.clip && videoAttachments ? (
              <ChatVideoAttachment
                path={ref.clip}
                chat={videoAttachments}
                place="sent"
                fallback={null}
                {...(videoMarks?.length ? { sentMarks: videoMarks } : {})}
              />
            ) : null}
            <div className="w-56 max-w-full rounded-md border border-(--border-subtle) bg-(--surface-overlay) py-1.5">
              {caption}
            </div>
          </li>
        )
      })}
    </ul>
  )
}
