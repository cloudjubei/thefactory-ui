import {
  RECORDER_DISPLAY_MEDIA_OPTIONS,
  RECORDER_SCREEN_UNAVAILABLE,
} from '../../headless/utils/recorderConstants'
import { regionInPicture } from '../../headless/utils/reportIssue'
import type { ScreenAccessHost, ScreenAccessStatus } from '../../headless/utils/reportIssueTypes'
import type {
  ScreenshotCaptureAdapter,
  ScreenshotCapturedPixels,
  ScreenshotPixelRect,
} from '../../headless/utils/screenshotAnnotationTypes'
import { cropPicture } from './pagePicture'

/** A picture of the desktop window, as the desktop's window capture hands it over. */
export type WindowSnapshot = {
  png: Uint8Array
  image: { width: number; height: number }
  viewport: { width: number; height: number }
}

/**
 * What the desktop shell exposes as `window.windowCapture`: whether it may record the screen, the
 * setting that allows it, and a picture of its own window taken inside the person's press.
 */
export interface WindowCaptureService {
  screenAccess(): Promise<ScreenAccessStatus>
  openScreenSettings(): Promise<void>
  capture(requestId: string): Promise<WindowSnapshot>
  cancel(requestId: string): Promise<void>
}

/** The desktop's window capture, or none on the web. */
export function windowCaptureOf(
  target: { windowCapture?: WindowCaptureService } = window as unknown as {
    windowCapture?: WindowCaptureService
  },
): WindowCaptureService | undefined {
  return target.windowCapture
}

/** The desktop's screen access, for Record's fix-it; none on the web, which asks each time. */
export function windowScreenAccess(
  service: WindowCaptureService | undefined = windowCaptureOf(),
): ScreenAccessHost | undefined {
  if (!service) return undefined
  return {
    status: () => service.screenAccess(),
    openSettings: () => service.openScreenSettings(),
  }
}

const NO_FRAME = 'Could not take a picture of the screen.'

async function pngOf(video: HTMLVideoElement): Promise<Blob> {
  const canvas = document.createElement('canvas')
  try {
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    const context = canvas.getContext('2d')
    if (!context) throw new Error(NO_FRAME)
    context.drawImage(video, 0, 0)
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((made) => (made ? resolve(made) : reject(new Error(NO_FRAME))), 'image/png'),
    )
  } finally {
    canvas.width = 0
    canvas.height = 0
  }
}

async function frameOf(stream: MediaStream): Promise<ScreenshotCapturedPixels> {
  const video = document.createElement('video')
  video.muted = true
  video.srcObject = stream
  try {
    await video.play()
    const blob = await pngOf(video)
    const surface = stream.getVideoTracks()[0]?.getSettings().displaySurface
    return {
      file: { name: 'overseer.png', size: blob.size, blob },
      image: { width: video.videoWidth, height: video.videoHeight },
      source: surface === 'browser' ? 'app' : 'display',
      ...(surface === 'browser'
        ? { appViewport: { width: window.innerWidth, height: window.innerHeight } }
        : {}),
    }
  } finally {
    video.srcObject = null
    stream.getTracks().forEach((track) => track.stop())
  }
}

type CropPicture = NonNullable<ScreenshotCaptureAdapter['crop']>

async function keptRegion(
  pixels: ScreenshotCapturedPixels,
  region: (() => ScreenshotPixelRect | null) | undefined,
  crop: CropPicture,
): Promise<ScreenshotCapturedPixels> {
  const shown = region?.()
  const viewport = pixels.appViewport
  if (!shown || !viewport) return pixels
  const rect = regionInPicture(shown, viewport, pixels.image)
  if (!rect) return pixels
  const kept = await crop(pixels, rect)
  return { ...kept, appViewport: { width: shown.width, height: shown.height } }
}

/**
 * Capture over Overseer itself: on the desktop, its own window from the window capture; on the
 * web, one frame of this tab as the browser shares it. Both are asked inside the Capture press.
 * `region` is where Overseer sits in the window (under the report's bar), in its points: the
 * picture keeps that part alone.
 */
export function overseerCaptureAdapter(
  service: WindowCaptureService | undefined = windowCaptureOf(),
  mediaDevices: MediaDevices | undefined = globalThis.navigator?.mediaDevices,
  region?: () => ScreenshotPixelRect | null,
  crop: CropPicture = cropPicture,
): ScreenshotCaptureAdapter {
  if (service) {
    return {
      capture: ({ signal }) => {
        const requestId = crypto.randomUUID()
        const onAbort = () => void service.cancel(requestId)
        signal.addEventListener('abort', onAbort, { once: true })
        return service.capture(requestId).then(
          (snapshot) => {
            signal.removeEventListener('abort', onAbort)
            const blob = new Blob([snapshot.png as BlobPart], { type: 'image/png' })
            return keptRegion(
              {
                file: { name: 'overseer.png', size: blob.size, blob },
                image: snapshot.image,
                source: 'app',
                appViewport: snapshot.viewport,
              },
              region,
              crop,
            )
          },
          (err: unknown) => {
            signal.removeEventListener('abort', onAbort)
            throw err
          },
        )
      },
      release: () => {},
      crop,
    }
  }
  if (!mediaDevices?.getDisplayMedia)
    return {
      unavailableReason: RECORDER_SCREEN_UNAVAILABLE,
      capture: () => Promise.reject(new Error(RECORDER_SCREEN_UNAVAILABLE)),
      release: () => {},
    }
  return {
    capture: ({ signal }) => {
      const asked = mediaDevices.getDisplayMedia(
        RECORDER_DISPLAY_MEDIA_OPTIONS as unknown as DisplayMediaStreamOptions,
      )
      return asked.then((stream) => {
        if (signal.aborted) {
          stream.getTracks().forEach((track) => track.stop())
          signal.throwIfAborted()
        }
        return frameOf(stream).then((pixels) =>
          pixels.source === 'app' ? keptRegion(pixels, region, crop) : pixels,
        )
      })
    },
    release: () => {},
    crop,
  }
}
