import { useEffect, useRef, useState, type ReactNode } from 'react'
import { usePdfPagesLoader } from '../../files/PdfPagesContext'
import type { PdfPagesDocument } from '../../files/pdfPageViewerTypes'

export type AttachmentFirstPageProps = {
  /** A viewable address for the PDF. */
  url: string
  /** How wide, in pixels, the page is drawn. */
  widthPx: number
  /** Shown where the page cannot be drawn (no page drawer, or a PDF that fails). */
  fallback: ReactNode
  className: string
  /** The marker the page's box carries (`data-callout-preview`, `data-tile-face`). */
  data: Record<`data-${string}`, string>
}

/**
 * A PDF's first page drawn with the app's page drawer (`PdfPagesProvider`), as an attachment tile
 * shows it on its face and larger in its callout; the fallback where it cannot be drawn.
 */
export default function AttachmentFirstPage({
  url,
  widthPx,
  fallback,
  className,
  data,
}: AttachmentFirstPageProps) {
  const load = usePdfPagesLoader()
  const canvas = useRef<HTMLCanvasElement>(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    if (!load) return
    let live = true
    let loaded: PdfPagesDocument | null = null
    load(url)
      .then(async (document) => {
        if (!live) {
          document.destroy()
          return
        }
        loaded = document
        const [first] = await document.model.pageSizes()
        if (!live || !first || !canvas.current) return
        await document.render(1, canvas.current, widthPx / first.width, 0)
      })
      .catch(() => {
        if (live) setFailed(true)
      })
    return () => {
      live = false
      loaded?.destroy()
    }
  }, [load, url, widthPx])
  if (!load || failed) return <>{fallback}</>
  return (
    <span {...data} className={className}>
      <canvas ref={canvas} aria-hidden className="block w-full" />
    </span>
  )
}
