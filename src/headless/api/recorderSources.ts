import { RECORDING_UNCAPTURED_INPUT_TYPES } from 'thefactory-tools/constants'
import type { RecordingNetworkEntry } from 'thefactory-tools/types'
import type { RecordingTaps } from './RecordingTaps'
import {
  RECORDER_CONSOLE_LEVELS,
  RECORDER_DIAGNOSTICS_INTERVAL_MS,
} from '../utils/recorderConstants'
import type {
  RecorderConsole,
  RecorderDiagnosticsPlatform,
  RecorderEventTarget,
  RecorderSink,
  RecorderSource,
  RecordingHttpTap,
  RecordingLocalAddress,
  RecordingWsTap,
  RrwebRecord,
} from '../utils/recorderTypes'
import {
  bodyTextOf,
  consoleTextOf,
  reasonOf,
  uncapturedInputSelector,
  withoutLocalAddress,
} from '../utils/recorderUtils'

/** The console's lines: each method is wrapped while recording, and put back after. */
export class ConsoleRecorderSource implements RecorderSource {
  readonly stream = 'console' as const
  private readonly _console: RecorderConsole

  constructor(target: RecorderConsole) {
    this._console = target
  }

  start(sink: RecorderSink): () => void {
    const target = this._console
    const restores = RECORDER_CONSOLE_LEVELS.map((level) => {
      const original = target[level]
      const wrapped = (...args: unknown[]) => {
        sink.push('console', sink.now(), { level, text: consoleTextOf(args) })
        original.apply(target, args)
      }
      target[level] = wrapped
      return () => {
        if (target[level] === wrapped) target[level] = original
      }
    })
    return () => restores.forEach((restore) => restore())
  }
}

export interface NetworkRecorderSourceOptions {
  /** Keep request and response bodies (and socket frames' text): only when the person ticked them in. */
  bodies?: boolean
}

function httpEntryOf(tap: RecordingHttpTap, bodies: boolean): Omit<RecordingNetworkEntry, 't'> {
  const requestBody = bodies ? bodyTextOf(tap.requestBody) : undefined
  const responseBody = bodies ? bodyTextOf(tap.responseBody) : undefined
  return {
    kind: 'http',
    ...(tap.method !== undefined ? { method: tap.method } : {}),
    url: tap.url,
    ...(tap.status !== undefined ? { status: tap.status } : {}),
    ...(tap.durationMs !== undefined ? { durationMs: tap.durationMs } : {}),
    ...(tap.failure !== undefined ? { failure: tap.failure } : {}),
    ...(tap.requestHeaders ? { requestHeaders: tap.requestHeaders } : {}),
    ...(tap.responseHeaders ? { responseHeaders: tap.responseHeaders } : {}),
    ...(requestBody !== undefined ? { requestBody } : {}),
    ...(responseBody !== undefined ? { responseBody } : {}),
  }
}

function wsEntryOf(tap: RecordingWsTap, bodies: boolean): Omit<RecordingNetworkEntry, 't'> {
  const body = bodies ? bodyTextOf(tap.body) : undefined
  return {
    kind: 'ws',
    url: tap.url,
    direction: tap.direction,
    size: tap.size,
    ...(body !== undefined
      ? tap.direction === 'out'
        ? { requestBody: body }
        : { responseBody: body }
      : {}),
  }
}

/** HTTP exchanges from the API client and frames of the live connection, as the taps report them. */
export class NetworkRecorderSource implements RecorderSource {
  readonly stream = 'network' as const
  private readonly _taps: RecordingTaps
  private readonly _options: NetworkRecorderSourceOptions

  constructor(taps: RecordingTaps, options: NetworkRecorderSourceOptions = {}) {
    this._taps = taps
    this._options = options
  }

  start(sink: RecorderSink): () => void {
    const bodies = this._options.bodies === true
    return this._taps.listen((tap) => {
      if (tap.kind === 'http') sink.push('network', tap.at, httpEntryOf(tap, bodies))
      else if (tap.kind === 'ws') sink.push('network', tap.at, wsEntryOf(tap, bodies))
    })
  }
}

/** The page's errors: uncaught errors, unhandled rejections, and render errors the screens caught. */
export class ErrorsRecorderSource implements RecorderSource {
  readonly stream = 'errors' as const
  private readonly _target: RecorderEventTarget
  private readonly _taps: RecordingTaps

  constructor(target: RecorderEventTarget, taps: RecordingTaps) {
    this._target = target
    this._taps = taps
  }

  start(sink: RecorderSink): () => void {
    const onError = (event: Event) => {
      const { message, error } = event as ErrorEvent
      sink.push('errors', sink.now(), {
        kind: 'error',
        ...reasonOf(error ?? message),
      })
    }
    const onRejection = (event: Event) => {
      sink.push('errors', sink.now(), {
        kind: 'unhandledrejection',
        ...reasonOf((event as PromiseRejectionEvent).reason),
      })
    }
    this._target.addEventListener('error', onError)
    this._target.addEventListener('unhandledrejection', onRejection)
    const stopTaps = this._taps.listen((tap) => {
      if (tap.kind !== 'render') return
      sink.push('errors', tap.at, {
        kind: 'render',
        message: tap.message,
        ...(tap.stack !== undefined ? { stack: tap.stack } : {}),
      })
    })
    return () => {
      this._target.removeEventListener('error', onError)
      this._target.removeEventListener('unhandledrejection', onRejection)
      stopTaps()
    }
  }
}

/**
 * Page changes, as rrweb records them: every input masked, password and file inputs never
 * captured. A page loaded from the disk (`address`) is named by its route and its files from the
 * app's root, never the folder it was installed in.
 */
export class DomRecorderSource implements RecorderSource {
  readonly stream = 'dom' as const
  private readonly _record: RrwebRecord
  private readonly _address: () => RecordingLocalAddress | null

  constructor(record: RrwebRecord, address: () => RecordingLocalAddress | null = () => null) {
    this._record = record
    this._address = address
  }

  start(sink: RecorderSink): () => void {
    const stop = this._record({
      emit: (event) => {
        const address = this._address()
        sink.push('dom', event.timestamp ?? sink.now(), {
          event: address ? withoutLocalAddress(event, address) : event,
        })
      },
      maskAllInputs: true,
      maskInputOptions: Object.fromEntries(
        RECORDING_UNCAPTURED_INPUT_TYPES.map((type) => [type, true]),
      ),
      blockSelector: uncapturedInputSelector(),
    })
    return () => stop?.()
  }
}

/** How the page runs, as the diagnostics overlay reads it: frames per second, heap, and the live connection. */
export class DiagnosticsRecorderSource implements RecorderSource {
  readonly stream = 'diagnostics' as const
  private readonly _platform: RecorderDiagnosticsPlatform
  private readonly _intervalMs: number

  constructor(
    platform: RecorderDiagnosticsPlatform,
    intervalMs: number = RECORDER_DIAGNOSTICS_INTERVAL_MS,
  ) {
    this._platform = platform
    this._intervalMs = intervalMs
  }

  start(sink: RecorderSink): () => void {
    const platform = this._platform
    let frames = 0
    let frame = 0
    let running = true
    const onFrame = () => {
      if (!running) return
      frames += 1
      frame = platform.requestFrame(onFrame)
    }
    frame = platform.requestFrame(onFrame)
    const timer = platform.setInterval(() => {
      const heapMb = platform.heapMb()
      const ws = platform.wsState()
      sink.push('diagnostics', sink.now(), {
        fps: Math.round((frames * 1_000) / this._intervalMs),
        ...(heapMb !== undefined ? { heapMb } : {}),
        ...(ws !== undefined ? { ws } : {}),
      })
      frames = 0
    }, this._intervalMs)
    return () => {
      running = false
      platform.cancelFrame(frame)
      platform.clearInterval(timer)
    }
  }
}
