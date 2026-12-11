import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import type {
  AttachmentTile as AttachmentTileView,
  AttachmentTilePointing,
} from '../../../../headless/utils/attachmentPointingTypes'
import { IconDelete, IconMaximize, IconPlay, IconPointer } from '../../../icons'
import { Button } from '../../../primitives/Button'
import Tooltip from '../../../primitives/Tooltip'
import { FileTypeIcon } from '../../files/FileTypeIcon'
import { ATTACHMENT_CALLOUT_EDGE_PX } from './attachmentTileConstants'

export type AttachmentTileProps = {
  /** The file as the tile shows it (`attachmentTileOf`). */
  tile: AttachmentTileView
  /** A picture of it (an image's own preview, a video's poster). */
  pictureUrl?: string | null
  /** Its face when drawn rather than loaded (a PDF's first page); its icon otherwise. */
  face?: ReactNode
  /** The callout's larger view, when not its picture or its icon (a page, a video playing). */
  preview?: ReactNode
  /** Point at it, in the callout before Full screen; left out, the host points at nothing. */
  pointing?: AttachmentTilePointing
  /** Full screen: a press on the tile, or the callout's button. */
  onFullScreen: () => void
  /** Remove, where the host lets the file go (the composer, sign-off). */
  onRemove?: () => void
  /** The host's own buttons after the callout's (Save to project). */
  actions?: ReactNode
  /** The callout drawn open, as a showcase state shows it. */
  calloutOpen?: boolean
  /** A button always shown in the tile's top-right corner, as Attach in a picker. */
  corner?: ReactNode
  /** Under its name, the tile's border in the same colour (a sign-off file nothing cites). */
  warning?: string
}

function Picture({
  tile,
  url,
  face,
}: {
  tile: AttachmentTileView
  url: string | null | undefined
  face?: ReactNode
}) {
  if (face) return <>{face}</>
  if (tile.preview === 'image' && url)
    return <img src={url} alt="" className="absolute inset-0 h-full w-full object-cover" />
  if (tile.preview === 'video')
    return (
      <>
        {url ? (
          <img src={url} alt="" className="absolute inset-0 h-full w-full object-cover" />
        ) : (
          <span className="absolute inset-0 bg-black" />
        )}
        <span className="pointer-events-none absolute flex size-9 items-center justify-center rounded-full bg-black/60 text-white">
          <IconPlay className="size-4 [&_polygon]:fill-white" />
        </span>
      </>
    )
  return <FileTypeIcon name={tile.name} size={32} />
}

/** The callout's larger view from a picture alone: an image whole, else its poster or its icon. */
export function CalloutPicture({
  tile,
  url,
}: {
  tile: AttachmentTileView
  url: string | null | undefined
}) {
  if (tile.preview === 'image' && url)
    return (
      <span className="block overflow-hidden rounded-md border border-(--border-subtle) bg-(--surface-overlay)">
        <img src={url} alt={tile.name} className="block max-h-56 w-full object-contain" />
      </span>
    )
  return (
    <span className="relative flex h-24 w-full items-center justify-center overflow-hidden rounded-md bg-(--surface-muted)">
      <Picture tile={tile} url={url} />
    </span>
  )
}

function Callout({ props }: { props: AttachmentTileProps }) {
  const { tile, pictureUrl, preview, pointing, onFullScreen, onRemove, actions } = props
  const large = preview ?? <CalloutPicture tile={tile} url={pictureUrl} />
  const attachment = tile.attachment
  return (
    <div className="flex w-72 flex-col gap-2">
      {large}
      <div className="flex min-w-0 items-center gap-1.5">
        <span
          title={tile.name}
          className="min-w-0 flex-1 truncate text-[11.5px] font-medium text-(--text-primary)"
        >
          {tile.name}
        </span>
        {pointing && tile.point && attachment ? (
          <Button
            variant="secondary"
            size="icon"
            aria-label={tile.point.label}
            title={tile.point.title}
            onClick={() => pointing.onPointAt(attachment)}
          >
            <IconPointer className="size-4" />
          </Button>
        ) : null}
        <Button
          variant="secondary"
          size="icon"
          aria-label={tile.fullScreen.label}
          title={tile.fullScreen.label}
          onClick={onFullScreen}
        >
          <IconMaximize className="size-4" />
        </Button>
        {onRemove && tile.remove ? (
          <Button
            variant="danger"
            size="icon"
            aria-label={tile.remove.label}
            title={tile.remove.label}
            onClick={onRemove}
          >
            <IconDelete className="size-4" />
          </Button>
        ) : null}
        {actions}
      </div>
    </div>
  )
}

function OpenCallout({ props }: { props: AttachmentTileProps }) {
  const box = useRef<HTMLDivElement>(null)
  const [shift, setShift] = useState(0)
  useLayoutEffect(() => {
    if (!box.current) return
    const { left, right } = box.current.getBoundingClientRect()
    if (left < 0) setShift(ATTACHMENT_CALLOUT_EDGE_PX - left)
    else if (right > window.innerWidth)
      setShift(window.innerWidth - right - ATTACHMENT_CALLOUT_EDGE_PX)
  }, [])
  return (
    <div
      ref={box}
      role="tooltip"
      className="ui-tooltip absolute bottom-full right-0 z-30 mb-2 p-2.5"
      style={shift ? { translate: `${shift}px` } : undefined}
    >
      <Callout props={props} />
    </div>
  )
}

/**
 * The one attachment tile, wherever a file is shown (a sent message, the composer, sign-off): its
 * picture (a PDF's first page), a video's play button or its type, its type icon in the corner and
 * its name under it, cut short and whole on hover. Hovered, a callout shows it larger with Point at it (only when the
 * host points), Full screen, and Remove where the host lets it go. A press opens it full screen.
 */
export default function AttachmentTile(props: AttachmentTileProps) {
  const { tile, pictureUrl, face, onFullScreen, calloutOpen = false, corner, warning } = props
  const front = (
    <button
      type="button"
      aria-label={tile.fullScreen.label}
      onClick={onFullScreen}
      className="relative flex h-[72px] w-24 cursor-pointer items-center justify-center overflow-hidden bg-(--surface-muted) focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--accent-primary)"
    >
      <Picture tile={tile} url={pictureUrl} face={face} />
      <span className="absolute left-1 top-1 flex rounded-xs bg-(--surface-raised)/90 p-0.5">
        <FileTypeIcon name={tile.name} size={14} />
      </span>
    </button>
  )
  return (
    <div
      data-attachment-tile={tile.path}
      className={`relative flex w-24 shrink-0 flex-col overflow-visible rounded-md border bg-(--surface-overlay) ${
        warning
          ? 'border-(--status-stuck-soft-fg)'
          : 'border-(--border-subtle) hover:border-(--border-strong)'
      }`}
    >
      {calloutOpen ? (
        <>
          <OpenCallout props={props} />
          {front}
        </>
      ) : (
        <Tooltip
          content={<Callout props={props} />}
          placement="top"
          allowedPlacements={['top', 'bottom']}
          delayMs={150}
          zIndex={2000}
          disableClickToggle
          anchorClassName="block"
        >
          {front}
        </Tooltip>
      )}
      <span
        title={tile.name}
        className="truncate px-2 py-1.5 text-[11px] font-medium leading-[15px] text-(--text-primary)"
      >
        {tile.name}
      </span>
      {warning ? (
        <span className="px-2 pb-1.5 text-[11px] leading-[15px] text-(--status-stuck-soft-fg)">
          {warning}
        </span>
      ) : null}
      {corner ? <span className="absolute right-1 top-1 flex">{corner}</span> : null}
    </div>
  )
}
