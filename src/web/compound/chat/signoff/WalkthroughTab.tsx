import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent,
  type ReactNode,
} from 'react'

import {
  useReviewEvidenceMediaUrl,
  VIDEO_PAIRS_COPY,
  WALKTHROUGH_SCRUBBER_TEXT,
  walkthroughScrubber,
  walkthroughScrubSeconds,
  walkthroughScrubStep,
  type EvidenceTile,
  type ProofVideoPairView,
  type WalkthroughBeat,
} from '../../../../headless'
import { Button } from '../../../primitives/Button'
import { IconDownload, IconMaximize } from '../../../icons'
import { downloadDataUri } from './download'
import TraceDownload from './TraceDownload'

export type WalkthroughTabProps = {
  projectId: string
  recordings: readonly EvidenceTile[]
  /** The before/after recordings a proof judged, each pair played side by side above the rest. */
  videoPairs?: readonly ProofVideoPairView[]
  /** What each recording says under itself: whether it counts as proof. */
  renderFooter?: (tile: EvidenceTile) => ReactNode
}

type SeekHandler = (atSec: number, play: boolean) => void

/**
 * The filed beats, on our own bar. The browser's control strip already scrubs,
 * and it cannot show a mark for each moment the recording was filed with.
 */
function BeatScrubber({
  beats,
  atSec,
  durationSec,
  onSeek,
  onScrubStart,
  onScrubEnd,
}: {
  beats: readonly WalkthroughBeat[] | undefined
  atSec: number
  durationSec: number
  /** Plays from a moment. Absent until the recording can be seeked. */
  onSeek?: SeekHandler
  onScrubStart?: () => void
  onScrubEnd?: () => void
}) {
  const view = walkthroughScrubber(beats, atSec, durationSec)
  const trackRef = useRef<HTMLDivElement>(null)
  if (!view) return null
  const bar =
    onSeek && view.durationSec !== undefined && view.playheadPercent !== undefined
      ? view
      : undefined

  const seekAt = (ratio: number) => {
    if (!onSeek || view.durationSec === undefined) return
    const seconds = walkthroughScrubSeconds(ratio, view.durationSec)
    if (seconds !== undefined) onSeek(seconds, false)
  }
  const onTrackPointer = (event: PointerEvent<HTMLDivElement>) => {
    const rect = trackRef.current?.getBoundingClientRect()
    const ratio = rect && rect.width > 0 ? (event.clientX - rect.left) / rect.width : 0
    seekAt(ratio)
  }

  return (
    <div
      role="group"
      aria-label={WALKTHROUGH_SCRUBBER_TEXT.beats}
      className="flex flex-col gap-1.5"
    >
      {bar ? (
        <div className="flex items-center gap-2.5 text-[12px] tabular-nums text-(--text-secondary)">
          <span>{bar.atTime}</span>
          <div className="relative h-[18px] flex-1">
            <div
              ref={trackRef}
              role="slider"
              tabIndex={0}
              aria-label={WALKTHROUGH_SCRUBBER_TEXT.scrubber}
              aria-valuemin={0}
              aria-valuemax={bar.durationSec}
              aria-valuenow={bar.atSec}
              aria-valuetext={WALKTHROUGH_SCRUBBER_TEXT.position(
                bar.atTime,
                bar.durationTime ?? bar.atTime,
                bar.current?.label,
              )}
              onPointerDown={(event) => {
                onScrubStart?.()
                event.currentTarget.setPointerCapture(event.pointerId)
                onTrackPointer(event)
              }}
              onPointerMove={(event) => {
                if (event.currentTarget.hasPointerCapture(event.pointerId)) onTrackPointer(event)
              }}
              onPointerUp={() => onScrubEnd?.()}
              onPointerCancel={() => onScrubEnd?.()}
              onKeyDown={(event) => {
                if (bar.durationSec === undefined) return
                const direction =
                  event.key === 'ArrowRight' || event.key === 'ArrowUp'
                    ? 1
                    : event.key === 'ArrowLeft' || event.key === 'ArrowDown'
                      ? -1
                      : undefined
                if (direction) {
                  event.preventDefault()
                  const next = walkthroughScrubStep(
                    bar.atSec,
                    bar.durationSec,
                    direction,
                    event.shiftKey,
                  )
                  if (next !== undefined) onSeek?.(next, false)
                  return
                }
                if (event.key === 'Home') {
                  event.preventDefault()
                  onSeek?.(0, false)
                } else if (event.key === 'End') {
                  event.preventDefault()
                  onSeek?.(bar.durationSec, false)
                }
              }}
              className="absolute inset-0 cursor-pointer outline-none focus-visible:outline-2 focus-visible:outline-(--focus-ring)"
            >
              <span className="absolute inset-x-0 top-[7px] h-1 rounded-sm bg-(--border-default)" />
              <span
                className="absolute left-0 top-[7px] h-1 rounded-sm bg-(--accent-primary)"
                style={{ width: `${bar.playheadPercent}%` }}
              />
              <span
                aria-hidden
                className="pointer-events-none absolute top-[3px] size-3 -translate-x-1/2 rounded-full bg-(--accent-primary) shadow-[0_0_0_2px_var(--surface-raised)]"
                style={{ left: `${bar.playheadPercent}%` }}
              />
            </div>
            {bar.marks.map((mark) =>
              mark.percent === undefined ? null : (
                // The chip under the bar names this moment. The mark only seeks
                // from a pointer, so a screen reader does not hear it twice.
                <button
                  key={mark.key}
                  type="button"
                  tabIndex={-1}
                  aria-hidden
                  title={`${mark.time} · ${mark.label}`}
                  onPointerDown={(event) => event.stopPropagation()}
                  onClick={() => onSeek?.(mark.atSec, true)}
                  className="absolute top-0 z-10 h-[18px] w-3 -translate-x-1/2 cursor-pointer border-0 bg-transparent p-0"
                  style={{ left: `${mark.percent}%` }}
                >
                  <span
                    className={`mx-auto mt-0.5 block h-3.5 w-1 rounded-sm ${mark.current ? 'bg-(--accent-primary)' : 'bg-(--text-muted)'}`}
                  />
                </button>
              ),
            )}
          </div>
          <span>{bar.durationTime}</span>
        </div>
      ) : null}
      {view.current ? (
        <span className="text-[12.5px] text-(--text-primary)">
          <span className="tabular-nums text-(--text-secondary)">{view.current.time}</span>{' '}
          {view.current.label}
        </span>
      ) : null}
      <div className="flex flex-wrap gap-1">
        {view.marks.map((mark) =>
          onSeek ? (
            <button
              key={mark.key}
              type="button"
              aria-label={WALKTHROUGH_SCRUBBER_TEXT.playFrom(mark.time, mark.label)}
              aria-current={mark.current ? 'true' : undefined}
              onClick={() => onSeek(mark.atSec, true)}
              className={`inline-flex max-w-[220px] items-baseline gap-1.5 rounded-md border px-2 py-0.5 text-left text-[12px] focus-visible:outline-2 focus-visible:outline-(--focus-ring) ${
                mark.current
                  ? 'border-(--accent-primary) text-(--text-primary)'
                  : 'border-(--border-subtle) bg-(--surface-sunken) text-(--text-secondary)'
              }`}
            >
              <span className="shrink-0 tabular-nums">{mark.time}</span>
              <span className="truncate">{mark.label}</span>
            </button>
          ) : (
            <span
              key={mark.key}
              className="inline-flex max-w-[220px] items-baseline gap-1.5 rounded-md border border-(--border-subtle) bg-(--surface-sunken) px-2 py-0.5 text-[12px] text-(--text-secondary)"
            >
              <span className="shrink-0 tabular-nums">{mark.time}</span>
              <span className="truncate">{mark.label}</span>
            </span>
          ),
        )}
      </div>
    </div>
  )
}

export type WalkthroughRecordingProps = {
  projectId: string
  /** The recording: its item's id and media type, and what it is called. */
  tile: { ref: Pick<EvidenceTile['ref'], 'id' | 'mediaType' | 'beats'>; caption: string }
  /** Shown in place of the recording's own caption — a pair's "Before" or "After". */
  label?: string
  footer?: ReactNode
  /** Set while mounted: plays on from a moment. */
  seekRef?: { current: ((atSec: number) => void) | null }
  /** Where the playhead is, and how long the recording runs, as they become known. */
  onProgress?: (atSec: number, durationSec: number) => void
  /** Opens at this moment and plays from it — a reference to a moment of the recording. */
  startAt?: number
}

/** One recording, played by the browser's own player, with its fullscreen and save. */
export function WalkthroughRecording({
  projectId,
  tile,
  label,
  footer,
  seekRef,
  onProgress,
  startAt,
}: WalkthroughRecordingProps) {
  const { url, loading } = useReviewEvidenceMediaUrl(projectId, tile.ref.id)
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const positionRef = useRef(startAt ?? 0)
  const playingRef = useRef(startAt !== undefined)
  const restoringRef = useRef(false)
  const scrubbingRef = useRef(false)
  const hasBeats = (tile.ref.beats?.length ?? 0) > 0
  const [progress, setProgress] = useState({ atSec: startAt ?? 0, durationSec: 0 })

  const seekTo = (atSec: number, play: boolean) => {
    const video = videoRef.current
    const clamped = Math.max(0, atSec)
    positionRef.current = clamped
    if (hasBeats) setProgress((prev) => ({ ...prev, atSec: clamped }))
    if (!video) return
    video.currentTime = clamped
    if (play) {
      playingRef.current = true
      void video.play().catch(() => {})
    }
  }
  const seekToRef = useRef(seekTo)
  seekToRef.current = seekTo

  const reportProgress = (atSec: number, durationSec: number) => {
    if (hasBeats && !scrubbingRef.current) {
      setProgress((prev) => ({
        atSec: Number.isFinite(atSec) ? atSec : prev.atSec,
        durationSec:
          Number.isFinite(durationSec) && durationSec > 0 ? durationSec : prev.durationSec,
      }))
    }
    onProgress?.(atSec, durationSec)
  }

  useEffect(() => {
    if (!seekRef) return
    seekRef.current = (atSec) => seekToRef.current(atSec, true)
    return () => {
      seekRef.current = null
    }
  }, [seekRef])

  // Assign src only after fencing transport events. A declarative src update can
  // queue pause/timeupdate at zero before metadata arrives for the new grant.
  useLayoutEffect(() => {
    const video = videoRef.current
    if (!video || !url) return
    restoringRef.current = true
    video.src = url
  }, [url])

  const finishRestore = (video: HTMLVideoElement) => {
    restoringRef.current = false
    if (playingRef.current) void video.play().catch(() => {})
  }
  const stem = tile.caption.replace(/[^a-z0-9-]+/gi, '-').toLowerCase() || 'walkthrough'
  const ext = tile.ref.mediaType.split('/')[1] ?? 'mp4'

  return (
    <section className="flex flex-col gap-2 rounded-md border border-(--border-subtle) bg-(--surface-raised) p-2.5">
      <div className="flex items-center gap-2">
        <span className="min-w-0 truncate text-[10px] font-semibold uppercase tracking-wider text-(--text-muted)">
          {label ?? tile.caption}
        </span>
        <span className="flex-1" />
        <Button
          variant="secondary"
          size="icon"
          aria-label="Fullscreen"
          title="Fullscreen"
          disabled={!url}
          onClick={() => void videoRef.current?.requestFullscreen?.()}
        >
          <IconMaximize className="w-4 h-4" />
        </Button>
        <Button
          variant="secondary"
          size="icon"
          aria-label="Save the recording"
          title="Save the recording"
          disabled={!url}
          onClick={() => url && downloadDataUri(`${url}&download=true`, `${stem}.${ext}`)}
        >
          <IconDownload className="w-4 h-4" />
        </Button>
      </div>
      {url ? (
        // The browser's own transport: play, time, scrubber, and the settings
        // gear that hides everything else — the standard every player follows.
        <video
          ref={videoRef}
          preload="metadata"
          onTimeUpdate={(event) => {
            const video = event.currentTarget
            // A new grant resets the transport to 0 until the restoring seek
            // lands. Publishing that 0 moves the beat label to the start for
            // the length of the seek.
            if (restoringRef.current) return
            positionRef.current = video.currentTime
            reportProgress(video.currentTime, video.duration)
          }}
          onDurationChange={(event) => {
            const video = event.currentTarget
            reportProgress(
              restoringRef.current ? positionRef.current : video.currentTime,
              video.duration,
            )
          }}
          onPlay={() => {
            if (!restoringRef.current) playingRef.current = true
          }}
          onPause={() => {
            if (!restoringRef.current) playingRef.current = false
          }}
          onLoadedMetadata={(event) => {
            const video = event.currentTarget
            if (!restoringRef.current) return
            if (video.currentTime !== positionRef.current) {
              video.currentTime = positionRef.current
              // Keep ignoring reload events until the restoring seek completes.
            } else {
              finishRestore(video)
            }
          }}
          onSeeked={(event) => {
            if (restoringRef.current) finishRestore(event.currentTarget)
          }}
          controls
          playsInline
          className="max-h-[420px] w-full rounded-md border border-(--border-default) bg-black"
        />
      ) : (
        <div className="grid h-[210px] place-items-center rounded-md border border-(--border-default) bg-black/90 text-xs text-white/60">
          {loading ? 'Loading the recording…' : 'The recording could not be loaded.'}
        </div>
      )}
      <BeatScrubber
        beats={tile.ref.beats}
        atSec={progress.atSec}
        durationSec={progress.durationSec}
        {...(url
          ? {
              onSeek: (atSec: number, play: boolean) => seekToRef.current(atSec, play),
              onScrubStart: () => {
                scrubbingRef.current = true
              },
              onScrubEnd: () => {
                scrubbingRef.current = false
              },
            }
          : {})}
      />
      {footer}
    </section>
  )
}

/** One side of a recording pair: the recording, or why it is not here. */
function PairSide({
  projectId,
  tile,
  label,
  absent,
}: {
  projectId: string
  tile: EvidenceTile | undefined
  label: string
  absent: string | undefined
}) {
  if (tile) return <WalkthroughRecording projectId={projectId} tile={tile} label={label} />
  return (
    <section className="flex flex-col gap-2 rounded-md border border-(--border-subtle) bg-(--surface-raised) p-2.5">
      <span className="text-[10px] font-semibold uppercase tracking-wider text-(--text-muted)">
        {label}
      </span>
      <div className="grid h-[210px] place-items-center rounded-md border border-(--border-default) bg-black/90 text-xs text-white/60">
        {absent}
      </div>
    </section>
  )
}

/** A before and an after recording of one path, side by side — a new screen's after alone. */
function VideoPair({ projectId, pair }: { projectId: string; pair: ProofVideoPairView }) {
  return (
    <section
      aria-label={pair.subject}
      className="@container flex flex-col gap-2 rounded-lg border border-(--border-subtle) bg-(--surface-base) p-2.5"
    >
      <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5">
        <span className="min-w-0 truncate text-[12.5px] font-semibold text-(--text-primary)">
          {pair.subject}
        </span>
        <span
          className={`text-[11.5px] ${pair.counted ? 'text-(--status-done-soft-fg)' : 'text-(--text-secondary)'}`}
        >
          {pair.verdict}
        </span>
      </div>
      <div className={`grid grid-cols-1 gap-2 ${pair.newScreen ? '' : '@md:grid-cols-2'}`}>
        {pair.newScreen ? null : (
          <PairSide
            projectId={projectId}
            tile={pair.before}
            label={VIDEO_PAIRS_COPY.before}
            absent={pair.beforeAbsent}
          />
        )}
        <PairSide
          projectId={projectId}
          tile={pair.after}
          label={VIDEO_PAIRS_COPY.after}
          absent={pair.afterAbsent}
        />
      </div>
      {pair.note ? (
        <span className="text-[11.5px] text-(--text-secondary)">{pair.note}</span>
      ) : null}
    </section>
  )
}

/**
 * The verifier's screen recordings — proof of the PATH through the app, not
 * just its screens: the before/after pairs a proof judged first, each played
 * side by side, then every other recording.
 */
export default function WalkthroughTab({
  projectId,
  recordings,
  videoPairs = [],
  renderFooter,
}: WalkthroughTabProps) {
  return (
    <div className="flex flex-col gap-2">
      {videoPairs.length > 0 ? (
        <div className="flex flex-col gap-2">
          <div className="flex flex-col gap-0.5">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-(--text-muted)">
              {VIDEO_PAIRS_COPY.heading}
            </span>
            <span className="text-[11.5px] text-(--text-secondary)">{VIDEO_PAIRS_COPY.hint}</span>
          </div>
          {videoPairs.map((pair) => (
            <VideoPair key={pair.key} projectId={projectId} pair={pair} />
          ))}
        </div>
      ) : null}
      {recordings.map((tile) =>
        tile.ref.kind === 'trace' ? (
          <TraceDownload key={tile.ref.id} projectId={projectId} tile={tile} />
        ) : (
          <WalkthroughRecording
            key={tile.ref.id}
            projectId={projectId}
            tile={tile}
            {...(renderFooter ? { footer: renderFooter(tile) } : {})}
          />
        ),
      )}
    </div>
  )
}
