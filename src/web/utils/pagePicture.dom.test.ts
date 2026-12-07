import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ScreenshotCapturedPixels } from '../../headless/utils/screenshotAnnotationTypes'
import { cropPicture, remoteBrowserCaptureAdapter } from './pagePicture'

const metadata = {
  deviceWidth: 640,
  deviceHeight: 400,
  pageScaleFactor: 1,
  offsetTop: 0,
  scrollOffsetX: 0,
  scrollOffsetY: 0,
}

const drawn: unknown[][] = []
const decode = vi.fn<() => Promise<void>>()
const closed: number[] = []

beforeEach(() => {
  drawn.length = 0
  closed.length = 0
  Object.assign(URL, {
    createObjectURL: () => 'blob:picture',
    revokeObjectURL: () => closed.push(1),
  })
  Object.defineProperty(HTMLImageElement.prototype, 'decode', {
    configurable: true,
    writable: true,
    value: decode,
  })
  decode.mockReset()
  decode.mockResolvedValue(undefined)
  vi.spyOn(HTMLImageElement.prototype, 'naturalWidth', 'get').mockReturnValue(1280)
  vi.spyOn(HTMLImageElement.prototype, 'naturalHeight', 'get').mockReturnValue(800)
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(
    () =>
      ({
        drawImage: (...args: unknown[]) => drawn.push(args),
      }) as unknown as CanvasRenderingContext2D,
  )
  vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(function (
    this: HTMLCanvasElement,
    done: BlobCallback,
  ) {
    done(new Blob([`${this.width}x${this.height}`], { type: 'image/png' }))
  })
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

const signal = () => new AbortController().signal

describe('remoteBrowserCaptureAdapter', () => {
  it('takes the frame the website shows, sized as the page is', async () => {
    const adapter = remoteBrowserCaptureAdapter(() => ({ data: btoa('jpeg-bytes'), metadata }))
    const pixels = await adapter.capture({ signal: signal() })
    expect(pixels.source).toBe('app')
    expect(pixels.image).toEqual({ width: 1280, height: 800 })
    expect(pixels.appViewport).toEqual({ width: 640, height: 400 })
    expect(pixels.file.name).toBe('page.jpg')
    expect('blob' in pixels.file && pixels.file.blob.type).toBe('image/jpeg')
    expect(pixels.file.size).toBe('jpeg-bytes'.length)
    expect(closed).toHaveLength(1)
    adapter.release(pixels)
  })

  it('waits for a frame before it can take one', async () => {
    const adapter = remoteBrowserCaptureAdapter(() => null)
    await expect(adapter.capture({ signal: signal() })).rejects.toThrow('Wait for the page')
  })

  it('stops when asked before the picture is read', async () => {
    const abort = new AbortController()
    abort.abort(new Error('Stopped'))
    const adapter = remoteBrowserCaptureAdapter(() => ({ data: btoa('x'), metadata }))
    await expect(adapter.capture({ signal: abort.signal })).rejects.toThrow('Stopped')
  })

  it('says so when the frame cannot be read as a picture', async () => {
    decode.mockRejectedValueOnce(new Error('Undecodable'))
    const adapter = remoteBrowserCaptureAdapter(() => ({ data: btoa('x'), metadata }))
    await expect(adapter.capture({ signal: signal() })).rejects.toThrow('Undecodable')
    expect(closed).toHaveLength(1)
  })
})

describe('cropPicture', () => {
  const pixels: ScreenshotCapturedPixels = {
    file: { name: 'page.jpg', size: 3, blob: new Blob(['abc']) },
    image: { width: 1280, height: 800 },
    source: 'app',
    appViewport: { width: 640, height: 400 },
  }

  it('cuts the chosen part out as a new picture, rounded inward', async () => {
    const cropped = await cropPicture(pixels, { x: 10.5, y: 20, width: 100, height: 50 })
    expect(cropped.image).toEqual({ width: 99, height: 50 })
    expect(cropped.file.name).toBe('page-crop.png')
    expect(drawn[0]).toEqual([expect.anything(), 11, 20, 99, 50, 0, 0, 99, 50])
    expect(closed).toHaveLength(1)
  })

  it('refuses a crop outside the picture or a picture held by uri', async () => {
    await expect(cropPicture(pixels, { x: 1270, y: 0, width: 20, height: 5 })).rejects.toThrow(
      'outside',
    )
    await expect(
      cropPicture(
        { ...pixels, file: { name: 'a', uri: 'file:///a' } },
        { x: 0, y: 0, width: 1, height: 1 },
      ),
    ).rejects.toThrow('outside')
  })

  it('says so when the picture cannot be drawn or kept', async () => {
    vi.mocked(HTMLCanvasElement.prototype.getContext).mockReturnValueOnce(null)
    await expect(cropPicture(pixels, { x: 0, y: 0, width: 5, height: 5 })).rejects.toThrow(
      'Could not crop',
    )
    vi.mocked(HTMLCanvasElement.prototype.toBlob).mockImplementationOnce((done) => done(null))
    await expect(cropPicture(pixels, { x: 0, y: 0, width: 5, height: 5 })).rejects.toThrow(
      'Could not crop',
    )
  })
})
