import { useId, useRef, useState, type MouseEvent } from 'react'
import type { RecordingStreamName } from 'thefactory-tools/types'
import { appNoteRows } from '../../../headless/utils/appNotes'
import { APP_NOTE_TEXT } from '../../../headless/utils/appNotesConstants'
import type { AppNote } from '../../../headless/utils/appNotesTypes'
import { reportClock } from '../../../headless/utils/reportIssue'
import {
  REPORT_ISSUE_CHROME_ATTRIBUTE,
  REPORT_ISSUE_TEXT,
} from '../../../headless/utils/reportIssueConstants'
import type {
  ReportIssueMarkRow,
  ReportIssueProject,
  ReportIssueStreamRow,
} from '../../../headless/utils/reportIssueTypes'
import { IconFlag } from '../../icons'
import Alert from '../../primitives/Alert'
import { Button } from '../../primitives/Button'
import { Input } from '../../primitives/Input'
import { Modal } from '../../primitives/Modal'
import { NativeSelect } from '../../primitives/NativeSelect'
import { Textarea } from '../../primitives/Textarea'
import AppNoteNumber from '../chat/AppNoteNumber'

export type ReportIssueReviewSheetProps = {
  /** The clip to play; null for a report with no clip. */
  clipUrl: string | null
  durationMs: number
  /** It stopped on its own at the longest a recording runs. */
  capped: boolean
  maxClipMs: number
  marks: readonly ReportIssueMarkRow[]
  onMarkNote: (index: number, note: string) => void
  onRemoveMark: (index: number) => void
  notes: readonly AppNote[]
  streams: readonly ReportIssueStreamRow[]
  onTick: (stream: RecordingStreamName) => void
  /** The projects it can be about; the first choice is always none (Overseer itself). */
  projects: readonly ReportIssueProject[]
  projectId: string
  onProject: (projectId: string) => void
  text: string
  onText: (text: string) => void
  /** Why the last Open in Assistant failed: everything stays, Try again opens it again. */
  error: string | null
  opening: boolean
  /** The screen is being asked for: Record again waits. */
  starting?: boolean
  /** Discard or Close throw it all away: asked first. */
  onDiscard: () => void
  /** Open already asking whether to discard, as its scene shows it. */
  askDiscard?: boolean
  /** Record again: ask for the screen inside this click. */
  onRecordAgain: (event: MouseEvent<HTMLButtonElement>) => void
  /**
   * Record again was refused and the desktop may not record the screen: a short fix-it that opens
   * the setting. Record again stays on.
   */
  onOpenScreenSettings?: () => void
  onOpen: () => void
}

function ClipPlayer({
  clipUrl,
  durationMs,
  marks,
}: Pick<ReportIssueReviewSheetProps, 'clipUrl' | 'durationMs' | 'marks'>) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const seek = (at: number) => {
    const video = videoRef.current
    if (video) video.currentTime = (at * durationMs) / 1000
  }
  return (
    <>
      <div className="relative aspect-video w-full overflow-hidden rounded-md bg-(--surface-muted)">
        {clipUrl ? (
          <video
            ref={videoRef}
            src={clipUrl}
            controls
            preload="metadata"
            aria-label={REPORT_ISSUE_TEXT.play}
            className="size-full object-contain"
          />
        ) : null}
        <span className="pointer-events-none absolute left-1.5 top-1.5 rounded bg-black/70 px-1 text-[11px] font-semibold tabular-nums text-white">
          {reportClock(durationMs)}
        </span>
      </div>
      {marks.length ? (
        <div className="relative h-4" aria-hidden>
          <span className="absolute inset-x-0 top-[7px] h-[3px] rounded-sm bg-(--border-subtle)" />
          {marks.map((mark) => (
            <button
              key={mark.index}
              type="button"
              tabIndex={-1}
              onClick={() => seek(mark.at)}
              className="absolute top-0 -ml-0.5 text-(--accent-primary)"
              style={{ left: `${mark.at * 100}%` }}
            >
              <IconFlag className="h-3.5 w-3" />
            </button>
          ))}
        </div>
      ) : null}
    </>
  )
}

/**
 * The review once the clip stopped, over the dimmed Overseer: the clip with its marked moments on
 * a scrubber and as rows with an optional note, the notes picked; a tick per stream (only Video at
 * first, the rest kept in the recording for the agent to read), the project it is about and a
 * message. Open in Assistant keeps it all in a new Assistant chat and sends nothing; when keeping
 * it fails it says why and keeps everything. Discard and Close ask before anything is thrown away.
 */
export default function ReportIssueReviewSheet({
  clipUrl,
  durationMs,
  capped,
  maxClipMs,
  marks,
  onMarkNote,
  onRemoveMark,
  notes,
  streams,
  onTick,
  projects,
  projectId,
  onProject,
  text,
  onText,
  error,
  opening,
  starting = false,
  onDiscard,
  askDiscard = false,
  onRecordAgain,
  onOpenScreenSettings,
  onOpen,
}: ReportIssueReviewSheetProps) {
  const rows = appNoteRows(notes)
  const [asking, setAsking] = useState(askDiscard)
  const askId = useId()
  return (
    <Modal
      isOpen
      onClose={() => setAsking(true)}
      title={REPORT_ISSUE_TEXT.sheetTitle}
      size="xl"
      closeOnEsc={false}
      closeOnOverlayClick={false}
      panelClassName="max-w-[820px]"
      footer={
        asking ? (
          <div
            role="group"
            aria-labelledby={askId}
            className="flex w-full items-center gap-2"
            {...{ [REPORT_ISSUE_CHROME_ATTRIBUTE]: '' }}
          >
            <span id={askId} className="flex-1 text-[13px] font-semibold text-(--text-primary)">
              {REPORT_ISSUE_TEXT.discardAsk}
            </span>
            <Button variant="secondary" onClick={() => setAsking(false)}>
              {REPORT_ISSUE_TEXT.keepIt}
            </Button>
            <Button variant="danger" onClick={onDiscard}>
              {REPORT_ISSUE_TEXT.discard}
            </Button>
          </div>
        ) : (
          <div
            className="flex w-full items-center gap-2"
            {...{ [REPORT_ISSUE_CHROME_ATTRIBUTE]: '' }}
          >
            <button
              type="button"
              onClick={() => setAsking(true)}
              disabled={opening}
              className="inline-flex h-8 items-center rounded-md px-2.5 text-[13px] font-semibold text-(--color-red-700) hover:bg-(--color-red-50) focus:outline-none focus:ring-2 focus:ring-(--focus-ring) disabled:opacity-50"
            >
              {REPORT_ISSUE_TEXT.discard}
            </button>
            <span className="flex-1" />
            <span data-window-capture className="inline-flex">
              <Button variant="secondary" onClick={onRecordAgain} disabled={opening || starting}>
                {REPORT_ISSUE_TEXT.recordAgain}
              </Button>
            </span>
            <Button onClick={onOpen} loading={opening}>
              {error ? REPORT_ISSUE_TEXT.retry : REPORT_ISSUE_TEXT.openInAssistant}
            </Button>
          </div>
        )
      }
    >
      <div className="flex flex-col gap-3" {...{ [REPORT_ISSUE_CHROME_ATTRIBUTE]: '' }}>
        {onOpenScreenSettings ? (
          <Alert>
            <span className="flex items-center gap-2">
              <span className="flex-1">{REPORT_ISSUE_TEXT.screenOff}</span>
              <Button variant="secondary" size="sm" onClick={onOpenScreenSettings}>
                {REPORT_ISSUE_TEXT.openSettings}
              </Button>
            </span>
          </Alert>
        ) : error ? (
          <Alert>{error}</Alert>
        ) : null}
        <div className="flex flex-col gap-[18px] md:flex-row">
          <div className="flex w-full flex-col gap-2 md:w-[380px] md:flex-none">
            {capped ? (
              <div className="rounded-md border border-(--color-gold-300) bg-(--color-gold-50) px-2 py-1.5 text-[12px] text-(--color-gold-800)">
                {REPORT_ISSUE_TEXT.stoppedAtCap(reportClock(maxClipMs))}
              </div>
            ) : null}
            <ClipPlayer clipUrl={clipUrl} durationMs={durationMs} marks={marks} />
            {marks.map((mark) => (
              <div
                key={mark.index}
                className="flex items-center gap-2 rounded-md border border-(--border-subtle) px-1.5 py-1"
              >
                <span className="inline-flex w-[52px] shrink-0 items-center gap-1 text-[12px] font-medium tabular-nums text-(--text-primary)">
                  <IconFlag className="h-2.5 w-2.5 text-(--accent-primary)" />
                  {mark.time}
                </span>
                <Input
                  size="sm"
                  value={mark.note}
                  placeholder={REPORT_ISSUE_TEXT.markNotePlaceholder}
                  aria-label={REPORT_ISSUE_TEXT.markNoteFor(mark.time)}
                  onChange={(event) => onMarkNote(mark.index, event.target.value)}
                  className="h-[26px] min-w-0 flex-1 px-2 text-[12px]"
                />
                <button
                  type="button"
                  aria-label={REPORT_ISSUE_TEXT.removeMark(mark.time)}
                  onClick={() => onRemoveMark(mark.index)}
                  className="inline-flex size-4 shrink-0 items-center justify-center text-[13px] leading-none opacity-60 hover:opacity-100"
                >
                  ×
                </button>
              </div>
            ))}
            {rows.length ? (
              <>
                <span className="mt-1 text-[12px] font-semibold text-(--text-secondary)">
                  {REPORT_ISSUE_TEXT.forTheAgent(APP_NOTE_TEXT.count(rows.length))}
                </span>
                {rows.map((row) => (
                  <div
                    key={row.id}
                    className="flex min-w-0 items-center gap-2 rounded-lg border border-(--border-subtle) px-2 py-1.5 text-[12px]"
                  >
                    <AppNoteNumber number={row.number} />
                    <strong className="shrink-0 whitespace-nowrap text-(--text-primary)">
                      {row.label}
                    </strong>
                    {row.comment ? (
                      <span className="truncate text-(--text-secondary)">— {row.comment}</span>
                    ) : null}
                  </div>
                ))}
              </>
            ) : null}
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-3">
            <div className="flex flex-col gap-1.5">
              <span className="text-[13px] font-semibold text-(--text-primary)">
                {REPORT_ISSUE_TEXT.inTheMessage}
              </span>
              {streams.map((row) => (
                <label
                  key={row.stream}
                  className={`flex items-center gap-2.5 rounded-lg border px-2.5 py-1.5 text-[13px] ${
                    row.fixed ? '' : 'cursor-pointer'
                  } ${
                    row.ticked
                      ? 'border-(--accent-primary) bg-(--accent-soft-bg)'
                      : 'border-(--border-subtle)'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={row.ticked}
                    disabled={row.fixed}
                    onChange={() => onTick(row.stream)}
                    className="size-4 accent-(--accent-primary)"
                  />
                  <span className="min-w-0 flex-1 truncate">
                    <strong className="font-semibold text-(--text-primary)">{row.name}</strong>{' '}
                    <span className="text-(--text-secondary)">{row.detail}</span>
                  </span>
                  <span
                    className={`shrink-0 text-[11px] ${
                      row.ticked
                        ? 'font-semibold text-(--accent-primary)'
                        : 'text-(--text-secondary)'
                    }`}
                  >
                    {row.state}
                  </span>
                </label>
              ))}
              <span className="text-[12px] leading-snug text-(--text-secondary)">
                {REPORT_ISSUE_TEXT.keptNote}
              </span>
            </div>
            <label className="flex flex-col gap-1 text-[13px] font-semibold text-(--text-primary)">
              {REPORT_ISSUE_TEXT.project}
              <NativeSelect
                size="sm"
                value={projectId}
                onChange={(event) => onProject(event.target.value)}
                className="font-normal"
              >
                <option value="">{REPORT_ISSUE_TEXT.noProject}</option>
                {projects.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.title}
                  </option>
                ))}
              </NativeSelect>
            </label>
            <label className="flex flex-col gap-1 text-[13px] font-semibold text-(--text-primary)">
              {REPORT_ISSUE_TEXT.message}
              <Textarea
                rows={3}
                value={text}
                placeholder={REPORT_ISSUE_TEXT.messagePlaceholder}
                onChange={(event) => onText(event.target.value)}
                className="resize-none font-normal"
              />
            </label>
          </div>
        </div>
      </div>
    </Modal>
  )
}
