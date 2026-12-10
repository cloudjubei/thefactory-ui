import { useEffect, useState, type ReactNode } from 'react'
import { attachmentDisplayName } from 'thefactory-tools/utils'
import { FullScreenOverlay } from '../../primitives/FullScreenOverlay'
import ImageViewer from '../files/ImageViewer'
import type { ChatFileSaving } from '../../../headless/utils/chatFileSaveTypes'
import AttachmentFileChip from './AttachmentFileChip'
import ChatFileSaveButton from './ChatFileSaveButton'

export type SentImageAttachmentProps = {
  path: string
  getPreviewUrl: (path: string) => Promise<string | null>
  /** An image an agent showed: Save to project sits on its thumbnail and in its full-size view. */
  saving?: ChatFileSaving
  /** Starts in its full-size view, as a showcase state shows it. */
  defaultOpen?: boolean
  /** The name shown, when it is not the path's own: a filed item's label. */
  name?: string
  /** Buttons always shown in the thumbnail's corner, as Remove. */
  actions?: ReactNode
}

/**
 * An image sent with a message, shown as a thumbnail that opens full size —
 * zoom and pan — so a screenshot stays readable after it was sent. Its name
 * sits under it, cut short to the thumbnail's width, whole on hover. An image an
 * agent showed carries Save to project in the thumbnail's corner. Falls back
 * to the file chip until the image loads, and when it cannot be read; the chip
 * still opens the preview, which says when the file is gone.
 */
export function SentImageAttachment({
  path,
  getPreviewUrl,
  saving,
  defaultOpen = false,
  name: shown,
  actions,
}: SentImageAttachmentProps) {
  const [url, setUrl] = useState<string | null>(null)
  const [open, setOpen] = useState(defaultOpen)
  const name = shown ?? attachmentDisplayName(path)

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
    const chip = (
      <AttachmentFileChip
        path={path}
        getPreviewUrl={getPreviewUrl}
        {...(shown ? { name: shown } : {})}
        {...(saving ? { saving } : {})}
      />
    )
    return actions ? (
      <span className="inline-flex items-center gap-1 self-start">
        {chip}
        {actions}
      </span>
    ) : (
      chip
    )
  }

  return (
    <>
      <span className="relative inline-flex self-start">
        <button
          type="button"
          className="group flex w-min min-w-24 max-w-60 flex-col overflow-hidden rounded-md border border-(--border-subtle) bg-(--surface-overlay) hover:border-(--border-strong) focus-visible:outline-2 focus-visible:outline-(--accent-primary)"
          onClick={() => setOpen(true)}
          title={name}
          aria-label={`Open ${name}`}
        >
          <img
            src={url}
            alt={name}
            className="block max-h-40 max-w-60 self-center object-contain"
          />
          <span className="w-0 min-w-full truncate border-t border-(--border-subtle) px-2 py-1 text-left text-[11px] font-medium leading-[15px] text-(--text-primary)">
            {name}
          </span>
        </button>
        {saving || actions ? (
          <span className="absolute right-1 top-1 flex gap-1">
            {saving ? <ChatFileSaveButton source={path} saving={saving} variant="overlay" /> : null}
            {actions}
          </span>
        ) : null}
      </span>
      <FullScreenOverlay
        isOpen={open}
        onClose={() => setOpen(false)}
        title={name}
        {...(saving
          ? { headerActions: <ChatFileSaveButton source={path} saving={saving} variant="button" /> }
          : {})}
      >
        <div className="h-full min-h-0 w-full">
          <ImageViewer src={url} alt={name} />
        </div>
      </FullScreenOverlay>
    </>
  )
}

export default SentImageAttachment
