import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { RecordingLineStreamName } from 'thefactory-tools/types'
import {
  ConsoleRecorderSource,
  DiagnosticsRecorderSource,
  DomRecorderSource,
  ErrorsRecorderSource,
  NetworkRecorderSource,
} from './recorderSources'
import { RecordingTaps } from './RecordingTaps'
import type {
  RecorderConsole,
  RecorderDiagnosticsPlatform,
  RecorderEventTarget,
  RecorderSink,
  RrwebRecord,
} from '../utils/recorderTypes'

type Pushed = { stream: RecordingLineStreamName; at: number; entry: Record<string, unknown> }

function fakeSink(now = 1_000): RecorderSink & { pushed: Pushed[] } {
  const pushed: Pushed[] = []
  return {
    pushed,
    now: () => now,
    push: (stream, at, entry) => {
      pushed.push({ stream, at, entry: entry as Record<string, unknown> })
    },
  }
}

describe('ConsoleRecorderSource', () => {
  function fakeConsole() {
    const calls: unknown[][] = []
    const record = (...args: unknown[]) => calls.push(args)
    const target: RecorderConsole = {
      log: record,
      info: record,
      warn: record,
      error: record,
      debug: record,
    }
    return { target, calls }
  }

  it('records each console line with its level, and still prints it', () => {
    const { target, calls } = fakeConsole()
    const sink = fakeSink()
    const stop = new ConsoleRecorderSource(target).start(sink)
    target.warn('slow', 3)
    target.error(new Error('bad'))
    stop()
    expect(sink.pushed).toEqual([
      { stream: 'console', at: 1_000, entry: { level: 'warn', text: 'slow 3' } },
      { stream: 'console', at: 1_000, entry: { level: 'error', text: 'Error: bad' } },
    ])
    expect(calls).toHaveLength(2)
  })

  it("records a line mixing text and an object with the object's secrets redacted", () => {
    const { target, calls } = fakeConsole()
    const sink = fakeSink()
    const settings = { apiKey: 'sk-live-X', password: 'hunter2' }
    const stop = new ConsoleRecorderSource(target).start(sink)
    target.log('saving settings', settings)
    stop()
    expect(sink.pushed[0]?.entry.text).toBe(
      'saving settings {"apiKey":"[REDACTED]","password":"[REDACTED]"}',
    )
    expect(calls).toEqual([['saving settings', settings]])
  })

  it('puts the console back as it was once stopped', () => {
    const { target } = fakeConsole()
    const original = target.log
    const sink = fakeSink()
    const stop = new ConsoleRecorderSource(target).start(sink)
    expect(target.log).not.toBe(original)
    stop()
    expect(target.log).toBe(original)
    target.log('after')
    expect(sink.pushed).toHaveLength(0)
  })

  it('leaves a method someone else replaced since', () => {
    const { target } = fakeConsole()
    const stop = new ConsoleRecorderSource(target).start(fakeSink())
    const theirs = () => {}
    target.info = theirs
    stop()
    expect(target.info).toBe(theirs)
  })
})

describe('NetworkRecorderSource', () => {
  it('records an exchange with its headers, leaving bodies out unless asked', () => {
    const taps = new RecordingTaps()
    const sink = fakeSink()
    const stop = new NetworkRecorderSource(taps).start(sink)
    taps.emit({
      kind: 'http',
      at: 1_200,
      method: 'POST',
      url: '/api/v1/chats',
      status: 500,
      durationMs: 30,
      requestHeaders: { a: '1' },
      responseHeaders: { b: '2' },
      requestBody: { q: 1 },
      responseBody: 'oops',
    })
    taps.emit({ kind: 'render', at: 1_300, message: 'not network' })
    stop()
    taps.emit({ kind: 'http', at: 1_400, url: '/after' })
    expect(sink.pushed).toEqual([
      {
        stream: 'network',
        at: 1_200,
        entry: {
          kind: 'http',
          method: 'POST',
          url: '/api/v1/chats',
          status: 500,
          durationMs: 30,
          requestHeaders: { a: '1' },
          responseHeaders: { b: '2' },
        },
      },
    ])
  })

  it('records bodies when asked, and a failure with no answer', () => {
    const taps = new RecordingTaps()
    const sink = fakeSink()
    new NetworkRecorderSource(taps, { bodies: true }).start(sink)
    taps.emit({
      kind: 'http',
      at: 1,
      url: '/x',
      requestBody: { q: 1 },
      responseBody: 'oops',
    })
    taps.emit({ kind: 'http', at: 2, url: '/y', failure: 'Network Error' })
    expect(sink.pushed.map((p) => p.entry)).toEqual([
      { kind: 'http', url: '/x', requestBody: '{"q":1}', responseBody: 'oops' },
      { kind: 'http', url: '/y', failure: 'Network Error' },
    ])
  })

  it('records socket frames by direction and size, their text only when asked', () => {
    const taps = new RecordingTaps()
    const plain = fakeSink()
    const withBodies = fakeSink()
    new NetworkRecorderSource(taps).start(plain)
    new NetworkRecorderSource(taps, { bodies: true }).start(withBodies)
    taps.emit({ kind: 'ws', at: 5, url: 'ws://h/ws', direction: 'in', size: 4, body: 'abcd' })
    taps.emit({ kind: 'ws', at: 6, url: 'ws://h/ws', direction: 'out', size: 2, body: 'hi' })
    expect(plain.pushed.map((p) => p.entry)).toEqual([
      { kind: 'ws', url: 'ws://h/ws', direction: 'in', size: 4 },
      { kind: 'ws', url: 'ws://h/ws', direction: 'out', size: 2 },
    ])
    expect(withBodies.pushed.map((p) => p.entry)).toEqual([
      { kind: 'ws', url: 'ws://h/ws', direction: 'in', size: 4, responseBody: 'abcd' },
      { kind: 'ws', url: 'ws://h/ws', direction: 'out', size: 2, requestBody: 'hi' },
    ])
  })

  it('redacts a long frame and a long body before cutting them', () => {
    const taps = new RecordingTaps()
    const sink = fakeSink()
    new NetworkRecorderSource(taps, { bodies: true }).start(sink)
    const secretJson = JSON.stringify({ apiKey: 'sk-live-SECRET1', filler: 'x'.repeat(12_000) })
    taps.emit({ kind: 'ws', at: 7, url: 'ws://h/ws', direction: 'in', size: 1, body: secretJson })
    taps.emit({ kind: 'http', at: 8, url: '/s', responseBody: JSON.parse(secretJson) })
    const kept = JSON.stringify(sink.pushed.map((p) => p.entry))
    expect(kept).not.toContain('sk-live-SECRET1')
    expect(kept.match(/\[REDACTED\]/g)).toHaveLength(2)
  })
})

describe('ErrorsRecorderSource', () => {
  function fakeTarget() {
    const listeners = new Map<string, Set<(event: Event) => void>>()
    const target: RecorderEventTarget = {
      addEventListener: (type, listener) => {
        const set = listeners.get(type) ?? new Set()
        set.add(listener)
        listeners.set(type, set)
      },
      removeEventListener: (type, listener) => {
        listeners.get(type)?.delete(listener)
      },
    }
    const fire = (type: string, event: object) =>
      listeners.get(type)?.forEach((listener) => listener(event as Event))
    return { target, fire, listeners }
  }

  it('records page errors, unhandled rejections and render errors', () => {
    const { target, fire } = fakeTarget()
    const taps = new RecordingTaps()
    const sink = fakeSink(2_000)
    new ErrorsRecorderSource(target, taps).start(sink)
    const thrown = new Error('x is undefined')
    fire('error', { message: 'Uncaught x is undefined', error: thrown })
    fire('error', { message: 'Script error.' })
    fire('unhandledrejection', { reason: 'nope' })
    taps.emit({ kind: 'render', at: 1_500, message: '[Stories] bad', stack: 's' })
    taps.emit({ kind: 'http', at: 1_600, url: '/x' })
    expect(sink.pushed).toEqual([
      {
        stream: 'errors',
        at: 2_000,
        entry: { kind: 'error', message: 'x is undefined', stack: thrown.stack },
      },
      { stream: 'errors', at: 2_000, entry: { kind: 'error', message: 'Script error.' } },
      { stream: 'errors', at: 2_000, entry: { kind: 'unhandledrejection', message: 'nope' } },
      {
        stream: 'errors',
        at: 1_500,
        entry: { kind: 'render', message: '[Stories] bad', stack: 's' },
      },
    ])
  })

  it('stops listening once stopped', () => {
    const { target, listeners } = fakeTarget()
    const taps = new RecordingTaps()
    const stop = new ErrorsRecorderSource(target, taps).start(fakeSink())
    stop()
    expect([...listeners.values()].every((set) => set.size === 0)).toBe(true)
    expect(taps.listening()).toBe(false)
  })
})

describe('DomRecorderSource', () => {
  it('records page changes with every input masked and uncaptured inputs blocked', () => {
    const stopRecord = vi.fn()
    let emit: ((event: { type: number; timestamp?: number }) => void) | undefined
    const record = vi.fn((options: Parameters<RrwebRecord>[0]) => {
      emit = options.emit
      return stopRecord
    })
    const sink = fakeSink(9_000)
    const stop = new DomRecorderSource(record).start(sink)
    emit?.({ type: 2, timestamp: 8_500 })
    emit?.({ type: 3 })
    stop()
    expect(record.mock.calls[0][0]).toMatchObject({
      maskAllInputs: true,
      maskInputOptions: { password: true },
      blockSelector: 'input[type="password"],input[type="file"]',
    })
    expect(sink.pushed).toEqual([
      { stream: 'dom', at: 8_500, entry: { event: { type: 2, timestamp: 8_500 } } },
      { stream: 'dom', at: 9_000, entry: { event: { type: 3 } } },
    ])
    expect(stopRecord).toHaveBeenCalled()
  })

  it('names a page loaded from the disk by its route, never the disk', () => {
    let emit: ((event: { type: number; timestamp?: number; data?: unknown }) => void) | undefined
    const record = vi.fn((options: Parameters<RrwebRecord>[0]) => {
      emit = options.emit
      return undefined
    })
    let route = '/projects/p'
    const sink = fakeSink(9_000)
    new DomRecorderSource(record, () => ({
      page: 'file:///Users/ann/O.app/r/index.html',
      folder: 'file:///Users/ann/O.app/r/',
      route,
    })).start(sink)
    emit?.({
      type: 4,
      timestamp: 1,
      data: { href: 'file:///Users/ann/O.app/r/index.html#/projects/p' },
    })
    route = '/projects/p/stories'
    emit?.({ type: 4, timestamp: 2, data: { href: 'file:///Users/ann/O.app/r/index.html#/x' } })
    expect(sink.pushed.map((pushed) => pushed.entry)).toEqual([
      { event: { type: 4, timestamp: 1, data: { href: '/projects/p' } } },
      { event: { type: 4, timestamp: 2, data: { href: '/projects/p/stories' } } },
    ])
  })

  it('keeps the events as they are when the page is not on the disk', () => {
    let emit: ((event: { type: number; data?: unknown }) => void) | undefined
    const sink = fakeSink()
    new DomRecorderSource(
      (options) => {
        emit = options.emit
        return undefined
      },
      () => null,
    ).start(sink)
    const event = { type: 4, data: { href: 'https://x.test/a' } }
    emit?.(event)
    expect(sink.pushed[0].entry.event).toBe(event)
  })

  it('stops cleanly when the recorder gave no stop', () => {
    const stop = new DomRecorderSource(() => undefined).start(fakeSink())
    expect(() => stop()).not.toThrow()
  })
})

describe('DiagnosticsRecorderSource', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  function fakePlatform(heap: number | undefined, ws: string | undefined) {
    let frame: (() => void) | undefined
    const cancelFrame = vi.fn()
    const platform: RecorderDiagnosticsPlatform = {
      requestFrame: (callback) => {
        frame = callback
        return 7
      },
      cancelFrame,
      heapMb: () => heap,
      wsState: () => ws,
      setInterval: (callback, ms) => setInterval(callback, ms),
      clearInterval: (handle) => clearInterval(handle),
    }
    return { platform, tickFrame: () => frame?.(), cancelFrame }
  }

  it('takes a reading each interval: frames per second, heap and the live connection', () => {
    const { platform, tickFrame } = fakePlatform(120, 'open')
    const sink = fakeSink(3_000)
    const stop = new DiagnosticsRecorderSource(platform, 500).start(sink)
    for (let i = 0; i < 30; i += 1) tickFrame()
    vi.advanceTimersByTime(500)
    stop()
    expect(sink.pushed).toEqual([
      { stream: 'diagnostics', at: 3_000, entry: { fps: 60, heapMb: 120, ws: 'open' } },
    ])
  })

  it('leaves out what the platform cannot read, and stops its sampling', () => {
    const { platform, cancelFrame } = fakePlatform(undefined, undefined)
    const sink = fakeSink()
    const stop = new DiagnosticsRecorderSource(platform, 1_000).start(sink)
    vi.advanceTimersByTime(1_000)
    stop()
    vi.advanceTimersByTime(5_000)
    expect(sink.pushed.map((p) => p.entry)).toEqual([{ fps: 0 }])
    expect(cancelFrame).toHaveBeenCalledWith(7)
  })
})
