import type { UiScreencastFrame } from '../api/generated'
import { frameSrc } from './remoteBrowser'
import type {
  FramePicture,
  ScreenshotImageSize,
  ScreenshotPixelRect,
} from './screenshotAnnotationTypes'

const positive = (value: number) => Number.isFinite(value) && value > 0

/** The picture a website's frame shows, for Capture; null before a frame with its page size. */
export function framePicture(frame: UiScreencastFrame | null): FramePicture | null {
  if (!frame?.data) return null
  const width = frame.metadata.deviceWidth
  const height = frame.metadata.deviceHeight
  if (!positive(width) || !positive(height)) return null
  const type = frameSrc(frame.data).slice('data:'.length).split(';', 1)[0]!
  return { type, base64: frame.data, viewport: { width, height } }
}

/**
 * A crop rounded inward to whole pixels, so no pixel outside what the person chose is kept; null
 * when nothing is left or it reaches outside the picture.
 */
export function inwardCrop(
  rect: ScreenshotPixelRect,
  image: ScreenshotImageSize,
): ScreenshotPixelRect | null {
  const x = Math.ceil(rect.x)
  const y = Math.ceil(rect.y)
  const width = Math.floor(rect.x + rect.width) - x
  const height = Math.floor(rect.y + rect.height) - y
  if (
    ![x, y, width, height].every(Number.isSafeInteger) ||
    x < 0 ||
    y < 0 ||
    width < 1 ||
    height < 1 ||
    x + width > image.width ||
    y + height > image.height
  )
    return null
  return { x, y, width, height }
}
