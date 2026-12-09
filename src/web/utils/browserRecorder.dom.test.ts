import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  DisplayMediaHost,
  browserClipPlatform,
  browserRecorderSources,
  overseerRecordingSource,
} from './browserRecorder'

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('DisplayMediaHost', () => {
  it('asks for this tab’s screen, video only, at once', () => {
    const stream = {} as MediaStream
    const getDisplayMedia = vi.fn(() => Promise.resolve(stream))
    const host = new DisplayMediaHost({ getDisplayMedia } as unknown as MediaDevices)
    const pending = host.requestStream()
    expect(getDisplayMedia).toHaveBeenCalledWith({
      video: { frameRate: 30 },
      audio: false,
      preferCurrentTab: true,
      selfBrowserSurface: 'include',
      surfaceSwitching: 'exclude',
    })
    return expect(pending).resolves.toBe(stream)
  })

  it('refuses when the browser cannot record the screen', async () => {
    await expect(new DisplayMediaHost(undefined).requestStream()).rejects.toThrow(
      'This browser cannot record the screen.',
    )
  })
})

describe('browserClipPlatform', () => {
  it('records with the browser’s MediaRecorder', () => {
    const made: unknown[] = []
    class FakeMediaRecorder {
      static isTypeSupported = (type: string) => type === 'video/webm'
      constructor(...args: unknown[]) {
        made.push(args)
      }
    }
    vi.stubGlobal('MediaRecorder', FakeMediaRecorder)
    const platform = browserClipPlatform()
    expect(platform?.isTypeSupported('video/webm')).toBe(true)
    const stream = {} as MediaStream
    platform?.create(stream, { mimeType: 'video/webm' })
    expect(made).toEqual([[stream, { mimeType: 'video/webm' }]])
  })

  it('has none where the browser has no MediaRecorder', () => {
    vi.stubGlobal('MediaRecorder', undefined)
    expect(browserClipPlatform()).toBeUndefined()
  })
})

describe('browserRecorderSources', () => {
  it('records every stream: page changes, console, network, errors and diagnostics', () => {
    expect(browserRecorderSources().map((source) => source.stream)).toEqual([
      'dom',
      'console',
      'network',
      'errors',
      'diagnostics',
    ])
  })

  it('reads the live connection’s state for the diagnostics', () => {
    vi.useFakeTimers()
    try {
      const sources = browserRecorderSources({ wsState: () => 'open' })
      const diagnostics = sources.find((source) => source.stream === 'diagnostics')
      const pushed: unknown[] = []
      const stop = diagnostics?.start({ now: () => 0, push: (_s, _a, entry) => pushed.push(entry) })
      vi.advanceTimersByTime(1_000)
      stop?.()
      expect(pushed[0]).toMatchObject({ ws: 'open' })
    } finally {
      vi.useRealTimers()
    }
  })
})

describe('browserRecorderSources page address', () => {
  function domOf(options: Parameters<typeof browserRecorderSources>[0]) {
    let emit: ((event: { type: number; data?: unknown }) => void) | undefined
    const sources = browserRecorderSources({
      ...options,
      record: (recordOptions) => {
        emit = recordOptions.emit
        return undefined
      },
    })
    const pushed: unknown[] = []
    sources[0].start({ now: () => 0, push: (_s, _a, entry) => pushed.push(entry) })
    return { emit: (event: { type: number; data?: unknown }) => emit?.(event), pushed }
  }

  it('names a desktop page loaded from the disk by the route shown', () => {
    const dom = domOf({
      route: () => '/projects/p',
      location: { protocol: 'file:', href: 'file:///Users/ann/O.app/r/index.html#/projects/p' },
    })
    dom.emit({ type: 4, data: { href: 'file:///Users/ann/O.app/r/index.html#/projects/p' } })
    expect(dom.pushed).toEqual([{ event: { type: 4, data: { href: '/projects/p' } } }])
  })

  it('names it by the app root when no route is given', () => {
    const dom = domOf({
      location: { protocol: 'file:', href: 'file:///Users/ann/O.app/r/index.html#/x' },
    })
    dom.emit({ type: 4, data: { href: 'file:///Users/ann/O.app/r/index.html#/x' } })
    expect(dom.pushed).toEqual([{ event: { type: 4, data: { href: '/' } } }])
  })

  it('keeps a page served over the network as it is', () => {
    const dom = domOf({ route: () => '/projects/p' })
    dom.emit({ type: 4, data: { href: 'http://localhost:3000/projects/p' } })
    expect(dom.pushed).toEqual([
      { event: { type: 4, data: { href: 'http://localhost:3000/projects/p' } } },
    ])
  })
})

describe('overseerRecordingSource', () => {
  it('names the screen by its address and title', () => {
    window.history.pushState({}, '', '/assistant/chat?x=1#top')
    document.title = 'Assistant'
    expect(overseerRecordingSource()).toEqual({
      kind: 'overseer',
      path: '/assistant/chat?x=1#top',
      title: 'Assistant',
    })
  })
})
