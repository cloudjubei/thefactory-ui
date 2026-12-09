import { useMemo, useState, type ReactNode } from 'react'
import type { ChatRecordingRef } from 'thefactory-tools/types'
import {
  composerVideoMarkRows,
  useChatVideoMedia,
  useVideoDigest,
  useVideoTimeline,
  videoAttachmentView,
  type ChatVideoAttachments,
} from '../../../headless'
import {
  recordingDraftLine,
  recordingMarksOf,
  recordingTickRows,
  recordingTitle,
  replaceRecording,
  withRecordingTick,
  withoutRecording,
} from '../../../headless/utils/chatRecordingView'
import { CHAT_RECORDING_TEXT } from '../../../headless/utils/chatRecordingViewConstants'
import { videoMarkKey } from '../../../headless/utils/videoMarks'
import { IconChevronDown, IconClose, IconVideo } from '../../icons'
import ComposerVideoMarks from './ComposerVideoMarks'

export type ComposerRecordingRowsProps = {
  recordings: readonly ChatRecordingRef[]
  /** Absent, the rows are read-only: no ticks to change, no Remove. */
  onChangeRecordings?: (recordings: ChatRecordingRef[]) => void
  /** Where the chat's clips read their poster, length and marks. Absent, a row shows no picture. */
  videoAttachments?: ChatVideoAttachments
  /** Opens every row's fold, for a showcase scene. */
  initialExpanded?: boolean
}

type RowProps = {
  recording: ChatRecordingRef
  onChange?: (next: ChatRecordingRef) => void
  onRemove?: () => void
  initialExpanded: boolean
  posterUrl?: string | null
  length?: string
  markCount: number
  marks?: ReactNode
}

const ICON_BUTTON =
  'inline-flex size-7 items-center justify-center rounded-md border border-(--border-default) bg-(--surface-raised) text-(--text-secondary) hover:bg-(--surface-hover) focus:outline-none focus:ring-2 focus:ring-(--focus-ring)'

function RecordingRow({
  recording,
  onChange,
  onRemove,
  initialExpanded,
  posterUrl,
  length,
  markCount,
  marks,
}: RowProps) {
  const [expanded, setExpanded] = useState(initialExpanded)
  const toggleLabel = expanded ? CHAT_RECORDING_TEXT.collapse : CHAT_RECORDING_TEXT.expand
  const facts = [length, markCount ? CHAT_RECORDING_TEXT.marks(markCount) : '']
    .filter(Boolean)
    .join(CHAT_RECORDING_TEXT.separator)
  return (
    <li className="flex flex-col gap-2 rounded-[10px] border border-(--border-subtle) bg-(--surface-raised) p-2">
      <div className="flex items-start gap-2.5">
        <span className="relative flex h-11 w-[72px] shrink-0 items-center justify-center overflow-hidden rounded-sm bg-(--surface-muted) text-(--text-muted)">
          {posterUrl ? (
            <img src={posterUrl} alt="" className="absolute inset-0 h-full w-full object-cover" />
          ) : (
            <IconVideo className="h-5 w-5" />
          )}
          {length ? (
            <span className="absolute bottom-0.5 right-0.5 rounded-xs bg-black/70 px-[3px] text-[10px] leading-[13px] tabular-nums text-white">
              {length}
            </span>
          ) : null}
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <div className="flex min-w-0 flex-wrap items-baseline gap-x-1.5">
            <strong className="max-w-full truncate text-[13px] font-semibold text-(--text-primary)">
              {recordingTitle(recording.source)}
            </strong>
            {facts ? (
              <span className="text-[11px] tabular-nums text-(--text-muted)">{facts}</span>
            ) : null}
          </div>
          <span className="text-[12px] leading-snug text-(--text-secondary)">
            {recordingDraftLine(recording)}
          </span>
        </div>
        <div className="flex shrink-0 gap-1">
          <button
            type="button"
            aria-label={toggleLabel}
            title={toggleLabel}
            aria-expanded={expanded}
            onClick={() => setExpanded(!expanded)}
            className={ICON_BUTTON}
          >
            <IconChevronDown
              className={`size-3.5 transition-transform ${expanded ? 'rotate-180' : ''}`}
            />
          </button>
          {onRemove ? (
            <button
              type="button"
              aria-label={CHAT_RECORDING_TEXT.remove}
              title={CHAT_RECORDING_TEXT.remove}
              onClick={onRemove}
              className={ICON_BUTTON}
            >
              <IconClose className="size-3.5" />
            </button>
          ) : null}
        </div>
      </div>
      {expanded ? (
        <div className="flex flex-col gap-2 border-t border-(--border-subtle) pt-2">
          {marks}
          <div className="flex flex-col gap-1">
            <span className="text-[12px] font-semibold text-(--text-secondary)">
              {CHAT_RECORDING_TEXT.inMessageHeading}
            </span>
            <div className="flex flex-wrap gap-1.5">
              {recordingTickRows(recording).map((row) => (
                <label
                  key={row.stream}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[12px] ${
                    onChange && !row.fixed ? 'cursor-pointer' : ''
                  } ${
                    row.ticked
                      ? 'border-(--accent-primary) bg-(--accent-soft-bg) text-(--text-primary)'
                      : 'border-(--border-subtle) text-(--text-secondary)'
                  }`}
                >
                  <input
                    type="checkbox"
                    aria-label={row.label}
                    checked={row.ticked}
                    disabled={!onChange || row.fixed}
                    onChange={() => onChange?.(withRecordingTick(recording, row.stream))}
                    className="size-3.5 accent-(--accent-primary)"
                  />
                  {row.name}
                </label>
              ))}
            </div>
            <span className="text-[11px] text-(--text-muted)">{CHAT_RECORDING_TEXT.keptNote}</span>
          </div>
        </div>
      ) : null}
    </li>
  )
}

function ClipRecordingRow({
  clip,
  chat,
  ...row
}: Omit<RowProps, 'posterUrl' | 'length' | 'markCount' | 'marks'> & {
  clip: string
  chat: ChatVideoAttachments
}) {
  const { digest } = useVideoDigest(chat, clip)
  const view = useMemo(() => videoAttachmentView(digest), [digest])
  const { stillUrl } = useChatVideoMedia(chat, clip, view.poster)
  const marked = chat.marks ? recordingMarksOf(chat.marks.items, row.recording) : []
  const timeline = useVideoTimeline(chat, clip, marked.length > 0)
  const marks = chat.marks
  return (
    <RecordingRow
      {...row}
      posterUrl={stillUrl}
      {...(view.length ? { length: view.length } : {})}
      markCount={marked.length}
      {...(marks && marked.length
        ? {
            marks: (
              <ComposerVideoMarks
                rows={composerVideoMarkRows(marks.items, clip, timeline)}
                onNote={marks.setNote}
                onRemove={marks.remove}
              />
            ),
          }
        : {})}
    />
  )
}

/**
 * The recordings waiting in the composer, as rows like its notes: each a picture of its clip with
 * the clip's length, what was recorded and how many moments were marked, and one line saying what
 * goes in the message and what stays in the recording. The chevron opens the marks, each with its
 * note, and a tick per stream to change before sending; × takes the recording and its marks off.
 */
export default function ComposerRecordingRows({
  recordings,
  onChangeRecordings,
  videoAttachments,
  initialExpanded = false,
}: ComposerRecordingRowsProps) {
  if (!recordings.length) return null
  const remove = (ref: ChatRecordingRef) => {
    const marks = videoAttachments?.marks
    if (marks)
      for (const mark of recordingMarksOf(marks.items, ref)) marks.remove(videoMarkKey(mark))
    onChangeRecordings?.(withoutRecording(recordings, ref.bundle))
  }
  return (
    <ul
      aria-label={CHAT_RECORDING_TEXT.recordingsOnMessage}
      className="flex flex-col gap-1.5 px-2 pt-2"
    >
      {recordings.map((ref) => {
        const row = {
          recording: ref,
          initialExpanded,
          ...(onChangeRecordings
            ? {
                onChange: (next: ChatRecordingRef) =>
                  onChangeRecordings(replaceRecording(recordings, next)),
                onRemove: () => remove(ref),
              }
            : {}),
        }
        return ref.clip && videoAttachments ? (
          <ClipRecordingRow key={ref.bundle} clip={ref.clip} chat={videoAttachments} {...row} />
        ) : (
          <RecordingRow key={ref.bundle} markCount={0} {...row} />
        )
      })}
    </ul>
  )
}
