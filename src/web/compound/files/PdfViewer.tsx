import PdfPageViewer from './PdfPageViewer'
import { usePdfPagesLoader } from './PdfPagesContext'

export type PdfViewerProps = {
  src: string
  title?: string
}

/**
 * A PDF preview: the page viewer where the app gives a loader (`PdfPagesProvider`), with find,
 * select and copy, zoom, the page box, the outline, rotate, print and download; otherwise the
 * browser's own viewer via `<object>`. The consumer supplies a fetchable URL.
 */
export function PdfViewer({ src, title }: PdfViewerProps) {
  const load = usePdfPagesLoader()
  if (load) return <PdfPageViewer url={src} title={title ?? 'document.pdf'} load={load} />
  return (
    <object
      type="application/pdf"
      data={src}
      aria-label={title ?? 'PDF preview'}
      className="w-full h-full"
    >
      <div className="p-4 text-sm text-(--text-secondary)">
        This browser can't render the PDF inline. <a href={src}>Open it in a new tab</a>.
      </div>
    </object>
  )
}

export default PdfViewer
