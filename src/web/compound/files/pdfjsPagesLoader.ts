import { loadPdfjsDocument, renderPdfjsPage } from '../../utils/pdfjsDocument'
import type { PdfPagesLoader } from './pdfPageViewerTypes'

/**
 * The page viewer's loader on the web: pdf.js on its worker at `workerSrc` (the address the host's
 * bundler gives `pdfjs-dist/build/pdf.worker.min.mjs`), drawing pages sharp on dense screens.
 */
export function pdfjsPagesLoader(workerSrc: string): PdfPagesLoader {
  return async (url) => {
    const { document, model } = await loadPdfjsDocument(url, workerSrc)
    return {
      model,
      render: (page, canvas, scale, rotation) =>
        renderPdfjsPage(document, page, canvas, scale, rotation, window.devicePixelRatio || 1),
      destroy: () => void document.loadingTask.destroy().catch(() => {}),
    }
  }
}
