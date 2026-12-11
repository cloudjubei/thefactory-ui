import { useEffect, useRef, useState } from 'react'
import type { AttachmentTilePlays } from '../../../../headless/utils/attachmentPointingTypes'
import { IconPlay, IconVolume, IconVolumeOff } from '../../../icons'
import { FileTypeIcon } from '../../files/FileTypeIcon'

export type AttachmentCalloutPlayerProps = {
  /** The file's viewable address. */
  url: string
  /** What plays (a video or a sound), and its press's label either way. */
  plays: AttachmentTilePlays
  /** A video's poster, shown until it plays. */
  posterUrl?: string | null
  /** The sound's name, for its icon. */
  name?: string
}

function start(media: HTMLMediaElement | null, onRefused: () => void) {
  if (!media) return
  Promise.resolve()
    .then(() => media.play())
    .catch(onRefused)
}

/**
 * A video or a sound playing in an attachment tile's callout, as soon as it shows: muted, as
 * browsers let a muted file play unpressed, with a corner button to sound it and mute it again
 * (it never plays or pauses). A press anywhere else pauses it and plays it again; a browser that
 * still will not start it leaves it on Play. Full screen, with the whole player, stays the
 * callout's own button. The file is let go when the callout closes.
 */
export default function AttachmentCalloutPlayer({
  url,
  plays,
  posterUrl,
  name,
}: AttachmentCalloutPlayerProps) {
  const media = useRef<HTMLVideoElement & HTMLAudioElement>(null)
  const [playing, setPlaying] = useState(false)
  const [muted, setMuted] = useState(true)

  useEffect(() => {
    const element = media.current
    if (!element) return
    start(element, () => setPlaying(false))
    return () => {
      element.pause()
      element.removeAttribute('src')
      element.load()
    }
  }, [url])

  const toggle = () => {
    const element = media.current
    if (!element) return
    if (element.paused) start(element, () => setPlaying(false))
    else element.pause()
  }

  const events = {
    onPlay: () => setPlaying(true),
    onPause: () => setPlaying(false),
    onEnded: () => setPlaying(false),
  }

  return (
    <div
      data-callout-preview={plays.kind}
      className="relative aspect-video w-full overflow-hidden rounded-md bg-black"
    >
      <button
        type="button"
        aria-label={playing ? plays.pause : plays.play}
        onClick={toggle}
        className="absolute inset-0 flex cursor-pointer items-center justify-center focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--accent-primary)"
      >
        {plays.kind === 'video' ? (
          <video
            ref={media}
            src={url}
            poster={posterUrl ?? undefined}
            muted={muted}
            playsInline
            preload="metadata"
            className="absolute inset-0 h-full w-full object-contain"
            {...events}
          />
        ) : (
          <>
            <audio ref={media} src={url} muted={muted} preload="metadata" {...events} />
            <FileTypeIcon name={name ?? ''} size={40} />
          </>
        )}
        {playing ? null : (
          <span className="pointer-events-none absolute flex size-10 items-center justify-center rounded-full bg-black/60 text-white">
            <IconPlay className="size-5 [&_polygon]:fill-white" />
          </span>
        )}
      </button>
      <button
        type="button"
        aria-label={muted ? plays.unmute : plays.mute}
        title={muted ? plays.unmute : plays.mute}
        onClick={() => setMuted(!muted)}
        className="absolute bottom-1.5 right-1.5 flex size-7 cursor-pointer items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80 focus-visible:outline-2 focus-visible:outline-(--accent-primary)"
      >
        {muted ? <IconVolumeOff className="size-4" /> : <IconVolume className="size-4" />}
      </button>
    </div>
  )
}
