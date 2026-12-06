import { framePicture, inwardCrop } from '../../headless/utils/pageCapture'
import type { UiScreencastFrame } from '../../headless/api/generated'
import type {
  ScreenshotCaptureAdapter,
  ScreenshotCapturedPixels,
  ScreenshotPixelRect,
} from '../../headless/utils/screenshotAnnotationTypes'

const NO_FRAME = 'Wait for the page to show, then capture it.'
const OUTSIDE = 'The crop is outside the picture.'
const NOT_CROPPED = 'Could not crop the picture.'

/** A picture decoded for drawing, whatever its type, and its object URL to let go of. */
async function decoded(blob: Blob): Promise<{ image: HTMLImageElement; close: () => void }> {
  const url = URL.createObjectURL(blob)
  const image = new Image()
  image.src = url
  try {
    await image.decode()
  } catch (error) {
    URL.revokeObjectURL(url)
    throw error
  }
  return { image, close: () => URL.revokeObjectURL(url) }
}

function blobOf(base64: string, type: string): Blob {
  const bytes = Uint8Array.from(atob(base64), (char) => char.charCodeAt(0))
  return new Blob([bytes], { type })
}

/**
 * Capture for a website beside the chat: the frame it shows now, sized as the page is, so a crop
 * is kept in the page's own points. Web and desktop alike.
 */
export function remoteBrowserCaptureAdapter(
  getFrame: () => UiScreencastFrame | null,
): ScreenshotCaptureAdapter {
  return {
    async capture({ signal }) {
      signal.throwIfAborted()
      const picture = framePicture(getFrame())
      if (!picture) throw new Error(NO_FRAME)
      const blob = blobOf(picture.base64, picture.type)
      const shown = await decoded(blob)
      const image = { width: shown.image.naturalWidth, height: shown.image.naturalHeight }
      shown.close()
      signal.throwIfAborted()
      return {
        file: { name: 'page.jpg', size: blob.size, blob },
        image,
        source: 'app',
        appViewport: picture.viewport,
      }
    },
    release: () => {},
    crop: cropPicture,
  }
}

/** The part of a held picture a crop keeps, as a new PNG, rounded inward to whole pixels. */
export async function cropPicture(
  pixels: ScreenshotCapturedPixels,
  rect: ScreenshotPixelRect,
): Promise<ScreenshotCapturedPixels> {
  const kept = inwardCrop(rect, pixels.image)
  if (!kept || !('blob' in pixels.file)) throw new Error(OUTSIDE)
  const picture = await decoded(pixels.file.blob)
  const canvas = document.createElement('canvas')
  try {
    canvas.width = kept.width
    canvas.height = kept.height
    const context = canvas.getContext('2d')
    if (!context) throw new Error(NOT_CROPPED)
    context.drawImage(
      picture.image,
      kept.x,
      kept.y,
      kept.width,
      kept.height,
      0,
      0,
      kept.width,
      kept.height,
    )
    const blob = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((made) => (made ? resolve(made) : reject(new Error(NOT_CROPPED))), 'image/png'),
    )
    return {
      ...pixels,
      file: { name: 'page-crop.png', size: blob.size, blob },
      image: { width: kept.width, height: kept.height },
    }
  } finally {
    picture.close()
    canvas.width = 0
    canvas.height = 0
  }
}
