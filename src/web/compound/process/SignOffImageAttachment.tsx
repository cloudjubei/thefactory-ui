import { useEffect, useState, type ReactNode } from 'react'
import { SIGN_OFF_ATTACHMENTS_TEXT as copy } from '../../../headless'
import { IconMaximize } from '../../icons'
import { Button } from '../../primitives/Button'
import { FullScreenOverlay } from '../../primitives/FullScreenOverlay'
import Tooltip from '../../primitives/Tooltip'
import ImageViewer from '../files/ImageViewer'
import AttachmentFileChip from '../chat/AttachmentFileChip'

export type SignOffImageAttachmentProps = {
  path: string
  name: string
  getPreviewUrl: (path: string) => Promise<string | null>
  /** Buttons beside Full screen in the callout, as Remove. */
  actions?: ReactNode
}

/**
 * A screenshot a Slack post goes out with, kept small: hovered, a callout shows
 * it larger with its buttons — Full screen, and any it is given, as Remove —
 * and clicking the larger view opens it full size in the viewer the chat uses.
 * Falls back to the file chip until the image loads.
 */
export default function SignOffImageAttachment({
  path,
  name,
  getPreviewUrl,
  actions,
}: SignOffImageAttachmentProps) {
  const [url, setUrl] = useState<string | null>(null)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    let live = true
    let loaded: string | null = null
    getPreviewUrl(path)
      .then((next) => {
        if (!next) return
        if (live) {
          loaded = next
          setUrl(next)
        } else URL.revokeObjectURL(next)
      })
      .catch(() => {})
    return () => {
      live = false
      if (loaded) URL.revokeObjectURL(loaded)
    }
  }, [path, getPreviewUrl])

  if (!url) {
    return (
      <span className="inline-flex items-center gap-1 self-start">
        <AttachmentFileChip path={name} name={name} />
        {actions}
      </span>
    )
  }

  const callout = (
    <div className="flex w-72 flex-col gap-2">
      <button
        type="button"
        className="block overflow-hidden rounded-md border border-(--border-subtle) bg-(--surface-overlay) focus-visible:outline-2 focus-visible:outline-(--accent-primary)"
        onClick={() => setOpen(true)}
        aria-label={copy.fullScreen(name)}
      >
        <img src={url} alt={name} className="block max-h-56 w-full object-contain" />
      </button>
      <div className="flex min-w-0 items-center gap-1.5">
        <span
          className="min-w-0 flex-1 truncate text-[11.5px] font-medium text-(--text-primary)"
          title={name}
        >
          {name}
        </span>
        <Button
          variant="secondary"
          size="icon"
          aria-label={copy.fullScreen(name)}
          title={copy.fullScreen(name)}
          onClick={() => setOpen(true)}
        >
          <IconMaximize className="size-4" />
        </Button>
        {actions}
      </div>
    </div>
  )

  return (
    <>
      <Tooltip
        content={callout}
        placement="top"
        allowedPlacements={['top', 'bottom']}
        delayMs={150}
        zIndex={2000}
        disableClickToggle
      >
        <button
          type="button"
          className="block overflow-hidden rounded-md border border-(--border-subtle) bg-(--surface-overlay) hover:border-(--border-strong) focus-visible:outline-2 focus-visible:outline-(--accent-primary)"
          onClick={() => setOpen(true)}
          aria-label={copy.open(name)}
          title={name}
        >
          <img src={url} alt={name} className="block h-12 w-16 object-cover" />
        </button>
      </Tooltip>
      <FullScreenOverlay isOpen={open} onClose={() => setOpen(false)} title={name}>
        <div className="h-full min-h-0 w-full">
          <ImageViewer src={url} alt={name} />
        </div>
      </FullScreenOverlay>
    </>
  )
}
