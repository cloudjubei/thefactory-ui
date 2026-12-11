import { attachmentPageUri } from '../../../headless/utils/attachmentPointing'
import type { PageRotation } from '../../../headless/utils/attachmentPointingTypes'
import { PdfDocumentModel } from '../../../headless/utils/PdfDocumentModel'
import type { PdfPageSize } from '../../../headless/utils/pdfDocumentTypes'
import type { PdfPagesLoader } from './pdfPageViewerTypes'

function pictureOf(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const picture = new Image()
    picture.onload = () => resolve(picture)
    picture.onerror = () => reject(new Error(`No picture at ${url}`))
    picture.src = url
  })
}

async function drawPicture(
  url: string,
  size: PdfPageSize,
  canvas: HTMLCanvasElement,
  scale: number,
  rotation: PageRotation,
): Promise<void> {
  const picture = await pictureOf(url)
  const width = Math.round(size.width * scale)
  const height = Math.round(size.height * scale)
  const sideways = rotation === 90 || rotation === 270
  canvas.width = sideways ? height : width
  canvas.height = sideways ? width : height
  canvas.style.width = `${canvas.width}px`
  canvas.style.height = `${canvas.height}px`
  const context = canvas.getContext('2d')
  if (!context) return
  context.translate(canvas.width / 2, canvas.height / 2)
  context.rotate((rotation * Math.PI) / 180)
  context.translate(-width / 2, -height / 2)
  context.drawImage(picture, 0, 0, width, height)
}

/**
 * The page viewer's loader where the app gives no pdf.js (`PdfPagesProvider`): the backend's
 * picture of each page (`?page=N` on the file's signed address), at the sizes the backend gave.
 * The pages show and take notes; there is no text to find, select or copy, no outline and no links.
 */
export function pagePicturesLoader(sizes: readonly PdfPageSize[]): PdfPagesLoader {
  return async (url) => ({
    model: new PdfDocumentModel({
      numPages: sizes.length,
      getPage: async (page) => {
        const size = sizes[page - 1] ?? { width: 0, height: 0 }
        return {
          getViewport: ({ scale }) => ({ width: size.width * scale, height: size.height * scale }),
          getTextContent: async () => ({ items: [] }),
          getAnnotations: async () => [],
        }
      },
      getOutline: async () => null,
      getDestination: async () => null,
      getPageIndex: async () => 0,
    }),
    render: (page, canvas, scale, rotation) =>
      drawPicture(
        attachmentPageUri(url, page),
        sizes[page - 1] ?? { width: 0, height: 0 },
        canvas,
        scale,
        rotation,
      ),
    destroy: () => {},
  })
}
