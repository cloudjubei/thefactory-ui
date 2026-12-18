import { useEffect, useRef, useState } from 'react'
import type { AttachmentPointing } from '../../../../headless/hooks/useAttachmentPointing'
import { ATTACHMENT_POINTING_TEXT } from '../../../../headless/utils/attachmentPointingConstants'
import {
  attachmentVideoFlagNote,
  attachmentVideoFlags,
  momentClock,
  momentTimeOf,
} from '../../../../headless/utils/attachmentPointing'
import type { AttachmentWhereInput } from '../../../../headless/utils/attachmentPointingTypes'
import { fitFrame } from '../../../../headless/utils/remoteBrowser'
import { IconPause, IconPlay } from '../../../icons'
import { useElementSize } from '../signoff/useElementSize'
import { recordingPageStrip } from '../../../../headless/utils/recordingPages'
import AttachmentMarkLayer from './AttachmentMarkLayer'
import RecordingPageStrip from './RecordingPageStrip'

export type AttachmentVideoBodyProps = {
  pointing: AttachmentPointing
  url: string
  where: string
  onWhere: (input: AttachmentWhereInput) => void
}

const SEEK_SLACK_SEC = 0.15

/**
 * An attached video with its own control bar: play or pause, the time, and a scrubber carrying a
 * numbered flag for each note's moment (the agent's in its colour); a flag goes to its moment and
 * shows its note. Mark and Capture pause it and draw over the paused frame. A recording of the
 * in-app browser has the pages it visited as a strip under the scrubber.
 */
export default function AttachmentVideoBody({
  pointing,
  url,
  where,
  onWhere,
}: AttachmentVideoBodyProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [stage, setStage] = useState<HTMLDivElement | null>(null)
  const room = useElementSize(stage)
  const [natural, setNatural] = useState<{ width: number; height: number } | null>(null)
  const [duration, setDuration] = useState(0)
  const [paused, setPaused] = useState(true)
  const { place, setPlace, mode } = pointing
  const time = place.timeSec ?? 0
  const fit =
    room && natural
      ? fitFrame({ width: room.w, height: room.h }, natural)
      : { x: 0, y: 0, width: 0, height: 0 }
  const flags = attachmentVideoFlags(pointing.notes, duration, pointing.shownNoteId)
  const pages = recordingPageStrip(pointing.attachment.pagesVisited ?? [], duration, time)

  useEffect(() => {
    onWhere({ video: { timeSec: time, paused } })
  }, [time, paused, onWhere])

  useEffect(() => {
    const video = videoRef.current
    if (video && mode !== 'browse' && !video.paused) video.pause()
  }, [mode])

  useEffect(() => {
    const video = videoRef.current
    if (video && Math.abs(video.currentTime - time) > SEEK_SLACK_SEC) video.currentTime = time
  }, [time])

  const toggle = () => {
    const video = videoRef.current
    if (!video) return
    if (video.paused) void video.play().catch(() => {})
    else video.pause()
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-black">
      <div ref={setStage} className="relative min-h-0 flex-1 overflow-hidden">
        <video
          ref={videoRef}
          src={url}
          playsInline
          preload="metadata"
          className="absolute inset-0 h-full w-full object-contain"
          onClick={mode === 'browse' ? toggle : undefined}
          onLoadedMetadata={({ currentTarget: video }) => {
            setNatural({ width: video.videoWidth, height: video.videoHeight })
            setDuration(Number.isFinite(video.duration) ? video.duration : 0)
            if (time) video.currentTime = time
          }}
          onPlay={() => setPaused(false)}
          onPause={({ currentTarget: video }) => {
            setPaused(true)
            setPlace({ ...place, timeSec: momentTimeOf(video.currentTime) })
          }}
          onTimeUpdate={({ currentTarget: video }) => {
            if (!video.paused) setPlace({ ...place, timeSec: momentTimeOf(video.currentTime) })
          }}
        />
        {natural && fit.width > 0 ? (
          <div
            className="absolute"
            style={{ left: fit.x, top: fit.y, width: fit.width, height: fit.height }}
          >
            <AttachmentMarkLayer
              pointing={pointing}
              shown={{
                drawnWidth: fit.width,
                drawnHeight: fit.height,
                naturalWidth: natural.width,
                naturalHeight: natural.height,
              }}
              place={place}
              where={where}
            />
          </div>
        ) : null}
      </div>
      <div
        className={`flex shrink-0 items-center gap-3 px-4 pt-5 text-[12px] text-white ${
          pages.length ? 'pb-9' : 'pb-3'
        }`}
      >
        <button
          type="button"
          aria-label={paused ? ATTACHMENT_POINTING_TEXT.play : ATTACHMENT_POINTING_TEXT.pause}
          title={paused ? ATTACHMENT_POINTING_TEXT.play : ATTACHMENT_POINTING_TEXT.pause}
          onClick={toggle}
          className="inline-flex size-7 shrink-0 items-center justify-center rounded-md hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-(--focus-ring)"
        >
          {paused ? (
            <IconPlay className="size-4 [&_polygon]:fill-white" />
          ) : (
            <IconPause className="size-4" />
          )}
        </button>
        <span className="shrink-0 tabular-nums">
          {ATTACHMENT_POINTING_TEXT.clock(momentClock(time), momentClock(duration))}
        </span>
        <div className="relative h-5 min-w-0 flex-1">
          <input
            type="range"
            aria-label={ATTACHMENT_POINTING_TEXT.seek}
            min={0}
            max={duration || 0}
            step={0.1}
            value={Math.min(time, duration || 0)}
            onChange={(event) =>
              setPlace({ ...place, timeSec: momentTimeOf(Number(event.target.value)) })
            }
            className="absolute inset-x-0 top-1/2 w-full -translate-y-1/2 accent-(--accent-primary)"
          />
          {flags.map((flag) => {
            const flashing = !!pointing.flashNoteId && flag.noteIds.includes(pointing.flashNoteId)
            return (
              <button
                key={flag.timeSec}
                type="button"
                aria-label={flag.label}
                title={flag.label}
                onClick={() =>
                  pointing.showNote(attachmentVideoFlagNote(flag, pointing.shownNoteId))
                }
                data-flashing={flashing}
                className={`absolute -top-4 inline-flex h-5 min-w-5 -translate-x-1/2 items-center whitespace-nowrap justify-center rounded-full px-1 text-[11px] font-semibold shadow-[0_0_0_2px_#000] ${
                  flashing ? 'animate-pulse ring-2 ring-white' : ''
                } ${
                  flag.agent
                    ? 'bg-(--status-running-bg) text-(--status-running-fg)'
                    : 'bg-(--accent-primary) text-(--text-on-accent)'
                }`}
                style={{ left: `${flag.at * 100}%` }}
              >
                {flag.badge}
              </button>
            )
          })}
          {pages.length ? (
            <div className="absolute inset-x-0 top-[calc(100%+8px)]">
              <RecordingPageStrip
                blocks={pages}
                onSeek={(timeSec) => setPlace({ ...place, timeSec: momentTimeOf(timeSec) })}
              />
            </div>
          ) : null}
        </div>
      </div>
    </div>
  )
}
