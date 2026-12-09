import { describe, expect, it, vi } from 'vitest'
import type {
  ScreenshotCapturedPixels,
  ScreenshotPixelRect,
} from '../../headless/utils/screenshotAnnotationTypes'
import {
  overseerCaptureAdapter,
  windowCaptureOf,
  windowScreenAccess,
  type WindowCaptureService,
} from './reportIssueHosts'

function service(overrides: Partial<WindowCaptureService> = {}): WindowCaptureService {
  return {
    screenAccess: vi.fn(async () => 'denied' as const),
    openScreenSettings: vi.fn(async () => {}),
    capture: vi.fn(async () => ({
      png: new Uint8Array([137, 80, 78, 71]),
      image: { width: 2880, height: 1800 },
      viewport: { width: 1440, height: 900 },
    })),
    cancel: vi.fn(async () => {}),
    ...overrides,
  }
}

describe('windowCaptureOf', () => {
  it('reads the desktop’s window capture, and none on the web', () => {
    const desktop = service()
    expect(windowCaptureOf({ windowCapture: desktop })).toBe(desktop)
    expect(windowCaptureOf({})).toBeUndefined()
  })
})

describe('windowScreenAccess', () => {
  it('asks the desktop whether it may record and opens its setting', async () => {
    const desktop = service()
    const access = windowScreenAccess(desktop)!
    expect(await access.status()).toBe('denied')
    await access.openSettings()
    expect(desktop.openScreenSettings).toHaveBeenCalledOnce()
  })

  it('has none on the web, which asks each time', () => {
    expect(windowScreenAccess(undefined)).toBeUndefined()
  })
})

describe('overseerCaptureAdapter', () => {
  it('takes the desktop window inside the press, sized as the window shows it', async () => {
    const desktop = service()
    const adapter = overseerCaptureAdapter(desktop, undefined)
    const pixels = await adapter.capture({ signal: new AbortController().signal })
    expect(desktop.capture).toHaveBeenCalledWith(expect.stringMatching(/^[0-9a-f-]{36}$/))
    expect(pixels).toMatchObject({
      image: { width: 2880, height: 1800 },
      source: 'app',
      appViewport: { width: 1440, height: 900 },
      file: { name: 'overseer.png', size: 4 },
    })
    expect(adapter.crop).toBeDefined()
  })

  it('cancels the desktop’s capture when it is dropped', async () => {
    const desktop = service({ capture: vi.fn(() => new Promise<never>(() => {})) })
    const abort = new AbortController()
    void overseerCaptureAdapter(desktop, undefined).capture({ signal: abort.signal })
    abort.abort()
    expect(desktop.cancel).toHaveBeenCalledWith(
      (desktop.capture as ReturnType<typeof vi.fn>).mock.calls[0]![0],
    )
  })

  it('says why where the browser records no screen', async () => {
    const adapter = overseerCaptureAdapter(undefined, undefined)
    expect(adapter.unavailableReason).toBe('This browser cannot record the screen.')
    await expect(adapter.capture({ signal: new AbortController().signal })).rejects.toThrow()
  })

  it('asks the browser for this tab inside the press on the web', () => {
    const getDisplayMedia = vi.fn(() => new Promise<MediaStream>(() => {}))
    const adapter = overseerCaptureAdapter(undefined, {
      getDisplayMedia,
    } as unknown as MediaDevices)
    void adapter.capture({ signal: new AbortController().signal })
    expect(getDisplayMedia).toHaveBeenCalledWith(
      expect.objectContaining({ preferCurrentTab: true }),
    )
  })

  it('keeps Overseer under the report’s bar, cut from the window’s picture', async () => {
    const desktop = service()
    const crop = vi.fn(async (pixels: ScreenshotCapturedPixels, rect: ScreenshotPixelRect) => ({
      ...pixels,
      file: { name: 'page-crop.png', size: 2, blob: new Blob(['ok']) },
      image: { width: rect.width, height: rect.height },
    }))
    const adapter = overseerCaptureAdapter(
      desktop,
      undefined,
      () => ({ x: 0, y: 48, width: 1440, height: 852 }),
      crop,
    )
    const pixels = await adapter.capture({ signal: new AbortController().signal })
    expect(crop).toHaveBeenCalledWith(
      expect.objectContaining({ image: { width: 2880, height: 1800 } }),
      {
        x: 0,
        y: 96,
        width: 2880,
        height: 1704,
      },
    )
    expect(pixels).toMatchObject({
      image: { width: 2880, height: 1704 },
      source: 'app',
      appViewport: { width: 1440, height: 852 },
    })
  })

  it('keeps the whole picture when Overseer fills the window', async () => {
    const crop = vi.fn()
    const adapter = overseerCaptureAdapter(
      service(),
      undefined,
      () => ({ x: 0, y: 0, width: 1440, height: 900 }),
      crop,
    )
    const pixels = await adapter.capture({ signal: new AbortController().signal })
    expect(crop).not.toHaveBeenCalled()
    expect(pixels.appViewport).toEqual({ width: 1440, height: 900 })
  })
})
