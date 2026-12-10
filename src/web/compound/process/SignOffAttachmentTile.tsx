import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  SIGN_OFF_ATTACHMENTS_TEXT as copy,
  VIDEO_PLAYBACK_TEXT,
  useReviewEvidenceMediaUrl,
  useSignOffAttachmentMedia,
  useSignOffAttachmentText,
  useVideoPlayback,
  type TicketUpdateCardFile,
  type UseVideoPlayback,
} from '../../../headless'
import { IconMaximize, IconPlay } from '../../icons'
import { Button } from '../../primitives/Button'
import { FullScreenOverlay } from '../../primitives/FullScreenOverlay'
import Tooltip from '../../primitives/Tooltip'
import ChatVideoPlayer, { type ChatVideoPlayerControl } from '../chat/ChatVideoPlayer'
import { FileTypeIcon } from '../files/FileTypeIcon'
import ImageViewer from '../files/ImageViewer'
import PdfViewer from '../files/PdfViewer'

export type SignOffAttachmentTileProps = {
  file: TicketUpdateCardFile
  /** Shown beside Full screen in its callout, as Remove. */
  actions?: ReactNode
  /** Attached, but nothing in the message's words speaks of it: a red border and a line saying so. */
  uncited?: boolean
  /** A button always shown in the tile's top-right corner, as Attach in a picker. */
  corner?: ReactNode
}

type Player = {
  playback: UseVideoPlayback
  fullscreenRef: { current: (() => void) | null }
  controlRef: { current: ChatVideoPlayerControl | null }
}

function TilePlayButton() {
  return (
    <span className="pointer-events-none absolute flex h-9 w-9 items-center justify-center rounded-full bg-black/60 text-white">
      <IconPlay className="h-4 w-4 [&_polygon]:fill-white" />
    </span>
  )
}

function CalloutVideo({ player, name }: { player: Player; name: string }) {
  const { playback } = player
  useEffect(() => {
    if (!playback.isOpen && playback.canPlay) playback.play()
  }, [playback])
  return (
    <div className="relative flex aspect-video w-full items-center justify-center overflow-hidden rounded-md bg-black">
      {playback.isOpen ? (
        <ChatVideoPlayer
          playback={playback}
          posterUrl={null}
          fullscreenRef={player.fullscreenRef}
          controlRef={player.controlRef}
        />
      ) : (
        <span className="text-[11px] text-white/80">{VIDEO_PLAYBACK_TEXT.play(name)}</span>
      )}
    </div>
  )
}

function CalloutText({ text }: { text: string | undefined }) {
  return (
    <pre className="m-0 max-h-56 overflow-auto whitespace-pre-wrap wrap-anywhere rounded-md border border-(--border-subtle) bg-(--surface-base) p-2 text-[11px] leading-[15px]">
      {text ?? ''}
    </pre>
  )
}

/**
 * One file a Slack post goes out with, the same small tile whatever it is:
 * its picture, a recording's play button or its type, its file-type icon in
 * the corner, and its name under it as the chat's video card names its video.
 * Hovered, a callout shows it larger — a picture, a recording playing, a PDF,
 * a sound or its words — with Full screen and its buttons. Clicking a picture,
 * a PDF or words opens it full screen; clicking a recording or a sound plays
 * or pauses the one in the callout.
 */
export default function SignOffAttachmentTile({
  file,
  actions,
  uncited = false,
  corner,
}: SignOffAttachmentTileProps) {
  const { media, videoSource } = useSignOffAttachmentMedia(file.link)
  const kind = file.kind
  const needsUrl = kind === 'pdf' || kind === 'audio' || kind === 'text'
  const content = useReviewEvidenceMediaUrl(
    needsUrl ? file.projectId : undefined,
    needsUrl ? file.evidenceId : undefined,
  )
  const text = useSignOffAttachmentText(kind === 'text' ? content.url : undefined)
  const playback = useVideoPlayback(kind === 'video' ? videoSource : undefined, undefined)
  const fullscreenRef = useRef<(() => void) | null>(null)
  const controlRef = useRef<ChatVideoPlayerControl | null>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const [open, setOpen] = useState(false)
  const player: Player = { playback, fullscreenRef, controlRef }
  const imageUrl = media.kind === 'image' ? media.url : undefined

  const goFullscreen = () => {
    if (kind !== 'video') return setOpen(true)
    if (fullscreenRef.current) fullscreenRef.current()
    else playback.play({ fullscreen: true })
  }

  const pressTile = () => {
    if (kind === 'video') {
      const control = controlRef.current
      if (!playback.isOpen || !control) return playback.play()
      return control.paused() ? control.resume() : control.pause()
    }
    if (kind === 'audio') {
      const audio = audioRef.current
      if (!audio) return
      return audio.paused ? void audio.play().catch(() => {}) : audio.pause()
    }
    if (kind !== 'file') setOpen(true)
  }

  const large =
    kind === 'image' && imageUrl ? (
      <button
        type="button"
        className="block w-full overflow-hidden rounded-md border border-(--border-subtle) bg-(--surface-overlay) focus-visible:outline-2 focus-visible:outline-(--accent-primary)"
        onClick={() => setOpen(true)}
        aria-label={copy.fullScreen(file.name)}
      >
        <img src={imageUrl} alt={file.name} className="block max-h-56 w-full object-contain" />
      </button>
    ) : kind === 'video' ? (
      <CalloutVideo player={player} name={file.name} />
    ) : kind === 'audio' && content.url ? (
      <audio ref={audioRef} src={content.url} controls autoPlay className="w-full" />
    ) : kind === 'pdf' && content.url ? (
      <div className="h-56 w-full overflow-hidden rounded-md border border-(--border-subtle)">
        <PdfViewer src={content.url} title={file.name} />
      </div>
    ) : kind === 'text' ? (
      <CalloutText text={text} />
    ) : (
      <div className="flex h-24 w-full items-center justify-center rounded-md bg-(--surface-muted)">
        <FileTypeIcon name={file.name} type={file.mediaType ?? null} size={40} />
      </div>
    )

  const callout = (
    <div className="flex w-72 flex-col gap-2">
      {large}
      <div className="flex min-w-0 items-center gap-1.5">
        <span
          className="min-w-0 flex-1 truncate text-[11.5px] font-medium text-(--text-primary)"
          title={file.name}
        >
          {file.name}
        </span>
        {kind !== 'file' ? (
          <Button
            variant="secondary"
            size="icon"
            aria-label={copy.fullScreen(file.name)}
            title={copy.fullScreen(file.name)}
            onClick={goFullscreen}
          >
            <IconMaximize className="size-4" />
          </Button>
        ) : null}
        {actions}
      </div>
    </div>
  )

  return (
    <>
      <div
        className={`relative flex w-24 shrink-0 flex-col overflow-hidden rounded-md border bg-(--surface-overlay) ${uncited ? 'border-(--status-stuck-soft-fg)' : 'border-(--border-subtle) hover:border-(--border-strong)'}`}
      >
        <Tooltip
          content={callout}
          placement="top"
          allowedPlacements={['top', 'bottom']}
          delayMs={150}
          zIndex={2000}
          disableClickToggle
          anchorClassName="block"
        >
          <button
            type="button"
            className="relative flex h-[72px] w-24 cursor-pointer items-center justify-center overflow-hidden bg-(--surface-muted) focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--accent-primary)"
            onClick={pressTile}
            aria-label={
              kind === 'video' ? VIDEO_PLAYBACK_TEXT.play(file.name) : copy.open(file.name)
            }
          >
            {kind === 'image' && imageUrl ? (
              <img src={imageUrl} alt="" className="absolute inset-0 h-full w-full object-cover" />
            ) : kind === 'video' ? (
              <>
                <span className="absolute inset-0 bg-black" />
                <TilePlayButton />
              </>
            ) : (
              <FileTypeIcon name={file.name} type={file.mediaType ?? null} size={32} />
            )}
            <span className="absolute left-1 top-1 flex rounded-xs bg-(--surface-raised)/90 p-0.5">
              <FileTypeIcon name={file.name} type={file.mediaType ?? null} size={14} />
            </span>
          </button>
        </Tooltip>
        <div className="flex min-w-0 flex-col gap-0.5 px-2 py-1.5 text-[11px] leading-[15px] text-(--text-secondary)">
          <span className="flex min-w-0 items-center gap-1.5 font-medium text-(--text-primary)">
            <span title={file.name} className="truncate">
              {file.name}
            </span>
          </span>
          {uncited ? <span className="text-(--status-stuck-soft-fg)">{copy.uncited}</span> : null}
        </div>
        {corner ? <span className="absolute right-1 top-1 flex">{corner}</span> : null}
      </div>
      {kind !== 'video' ? (
        <FullScreenOverlay isOpen={open} onClose={() => setOpen(false)} title={file.name}>
          <div className="h-full min-h-0 w-full">
            {kind === 'image' && imageUrl ? (
              <ImageViewer src={imageUrl} alt={file.name} />
            ) : kind === 'pdf' && content.url ? (
              <PdfViewer src={content.url} title={file.name} />
            ) : kind === 'audio' && content.url ? (
              <div className="flex h-full items-center justify-center p-6">
                <audio src={content.url} controls autoPlay className="w-full max-w-xl" />
              </div>
            ) : kind === 'text' ? (
              <pre className="m-0 h-full overflow-auto whitespace-pre-wrap wrap-anywhere p-4 text-sm">
                {text ?? ''}
              </pre>
            ) : null}
          </div>
        </FullScreenOverlay>
      ) : null}
    </>
  )
}
