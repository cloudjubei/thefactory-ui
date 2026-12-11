import type { PdfDocumentText } from '../../src/headless/utils/pdfDocumentTypes'

/**
 * The scene PDF's (`assets/pricing-spec.pdf`) text and outline as the backend reads them
 * (`POST /chat-attachments/document-text`, tools `documentText` run on that file): the phone's
 * Find and Outline on fixed data.
 */
export const ATTACHMENT_SCENE_PDF_TEXT: PdfDocumentText = {
  pages: [
    {
      width: 612,
      height: 792,
      runs: [
        { str: 'Pricing spec', x: 72, y: 68, width: 130.7, height: 24, endsLine: true },
        { str: 'Plans and prices, 2026', x: 72, y: 118, width: 142.41, height: 14, endsLine: true },
        { str: 'Team plan: $12 per seat a month', x: 72, y: 142, width: 206.22, height: 14 },
      ],
    },
    {
      width: 612,
      height: 792,
      runs: [
        { str: 'Annual billing', x: 72, y: 68, width: 142.73, height: 24, endsLine: true },
        { str: 'Annual $120 a seat', x: 72, y: 118, width: 120.64, height: 14, endsLine: true },
        { str: 'Billed once a year, ten months’ price', x: 72, y: 142, width: 225.65, height: 14 },
      ],
    },
    {
      width: 612,
      height: 792,
      runs: [
        { str: 'Checkout', x: 72, y: 68, width: 101.38, height: 24, endsLine: true },
        { str: 'Annual $144 a seat', x: 72, y: 118, width: 120.64, height: 14, endsLine: true },
        { str: 'Twelve months at the monthly price', x: 72, y: 142, width: 220.19, height: 14 },
      ],
    },
    {
      width: 612,
      height: 792,
      runs: [
        { str: 'Notes', x: 72, y: 68, width: 62.69, height: 24, endsLine: true },
        { str: 'Ask finance before changing prices', x: 72, y: 118, width: 217.88, height: 14 },
      ],
    },
  ],
  outline: [
    { title: 'Annual billing', level: 1, page: 2 },
    { title: 'Checkout', level: 1, page: 3 },
  ],
}
