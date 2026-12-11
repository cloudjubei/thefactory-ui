import { useEffect, useState, type ReactNode } from 'react'
import type { AttachmentTile } from '../../../../headless/utils/attachmentPointingTypes'
import AttachmentCalloutPlayer from './AttachmentCalloutPlayer'
import AttachmentFirstPage from './AttachmentFirstPage'
import { CalloutPicture } from './AttachmentTile'
import {
  ATTACHMENT_CALLOUT_HTML_WIDTH_PX,
  ATTACHMENT_CALLOUT_LINES,
  ATTACHMENT_CALLOUT_PAGE_WIDTH_PX,
} from './attachmentTileConstants'
import { useFilePreviewUrl } from './useFilePreviewUrl'

export type AttachmentCalloutPreviewProps = {
  tile: AttachmentTile
  /** A viewable address for the file, read once the callout shows. */
  getPreviewUrl?: (path: string) => Promise<string | null>
  /** A video's poster, when the chat knows it: shown until it plays. */
  posterUrl?: string | null
}

const FRAME = 'block w-full overflow-hidden rounded-md border border-(--border-subtle) bg-white'

function FirstLines({ url, fallback }: { url: string; fallback: ReactNode }) {
  const [text, setText] = useState<string | null>(null)
  useEffect(() => {
    let live = true
    fetch(url)
      .then((answer) => answer.text())
      .then(
        (body) => live && setText(body.split('\n').slice(0, ATTACHMENT_CALLOUT_LINES).join('\n')),
        () => {},
      )
    return () => {
      live = false
    }
  }, [url])
  if (text === null) return <>{fallback}</>
  return (
    <pre
      data-callout-preview="lines"
      className="m-0 max-h-56 overflow-hidden whitespace-pre-wrap break-words rounded-md border border-(--border-subtle) bg-(--surface-base) p-2 font-mono text-[11px] leading-[15px] text-(--text-primary)"
    >
      {text}
    </pre>
  )
}

function Page({ url, title }: { url: string; title: string }) {
  const scale = ATTACHMENT_CALLOUT_PAGE_WIDTH_PX / ATTACHMENT_CALLOUT_HTML_WIDTH_PX
  return (
    <span data-callout-preview="page" className={`${FRAME} relative h-44`}>
      <iframe
        src={url}
        title={title}
        sandbox=""
        tabIndex={-1}
        referrerPolicy="no-referrer"
        className="pointer-events-none absolute left-0 top-0 origin-top-left border-0"
        style={{
          width: ATTACHMENT_CALLOUT_HTML_WIDTH_PX,
          height: `${100 / scale}%`,
          transform: `scale(${scale})`,
        }}
      />
    </span>
  )
}

/**
 * The larger view in an attachment tile's callout, read once the callout shows: a PDF's first page,
 * a text document's first lines, an HTML file's page (no scripts), a video or a sound playing (a
 * press pauses it and plays it again), an image as it is. The tile's icon (a video's poster) until
 * it can show more.
 */
export default function AttachmentCalloutPreview({
  tile,
  getPreviewUrl,
  posterUrl,
}: AttachmentCalloutPreviewProps) {
  const kind = tile.preview
  const plays = tile.plays
  const reads = kind !== 'binary' || !!plays
  const url = useFilePreviewUrl(tile.path, reads, getPreviewUrl)
  const fallback = <CalloutPicture tile={tile} url={kind === 'video' ? posterUrl : url} />
  if (!url) return fallback
  if (plays)
    return (
      <AttachmentCalloutPlayer url={url} plays={plays} posterUrl={posterUrl} name={tile.name} />
    )
  switch (kind) {
    case 'pdf':
      return (
        <AttachmentFirstPage
          url={url}
          widthPx={ATTACHMENT_CALLOUT_PAGE_WIDTH_PX}
          fallback={fallback}
          className={`${FRAME} max-h-56`}
          data={{ 'data-callout-preview': 'page' }}
        />
      )
    case 'markdown':
    case 'text':
      return <FirstLines url={url} fallback={fallback} />
    case 'html':
      return <Page url={url} title={tile.name} />
    default:
      return fallback
  }
}
