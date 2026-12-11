import { createContext, useContext, type ReactNode } from 'react'
import type { PdfPagesLoader } from './pdfPageViewerTypes'

const PdfPagesContext = createContext<PdfPagesLoader | null>(null)

/**
 * Hands every PDF preview the app's page viewer loader (`pdfjsPagesLoader` with the bundler's
 * pdf.js worker): given, PDFs open in the page viewer; left out, in the browser's own viewer.
 */
export function PdfPagesProvider({
  load,
  children,
}: {
  load: PdfPagesLoader | null
  children: ReactNode
}) {
  return <PdfPagesContext.Provider value={load}>{children}</PdfPagesContext.Provider>
}

/** The app's PDF page loader, or null where the browser's viewer shows PDFs. */
export function usePdfPagesLoader(): PdfPagesLoader | null {
  return useContext(PdfPagesContext)
}
