import { record } from '@rrweb/record'
import type { RecordingSource } from 'thefactory-tools/types'
import {
  ConsoleRecorderSource,
  DiagnosticsRecorderSource,
  DomRecorderSource,
  ErrorsRecorderSource,
  NetworkRecorderSource,
} from '../../headless/api/recorderSources'
import { recordingTaps } from '../../headless/api/RecordingTaps'
import {
  RECORDER_DISPLAY_MEDIA_OPTIONS,
  RECORDER_LOCAL_ROOT,
  RECORDER_SCREEN_UNAVAILABLE,
} from '../../headless/utils/recorderConstants'
import type {
  ClipRecorderPlatform,
  RecorderSource,
  RecordingMediaHost,
  RrwebRecord,
} from '../../headless/utils/recorderTypes'
import { localAddressOf } from '../../headless/utils/recorderUtils'

/**
 * The screen as a browser gives it: `getDisplayMedia`, this tab first. Web and
 * desktop alike (desktop's main process serves the request). Call
 * {@link requestStream} inside the key handler or click that asked for it.
 */
export class DisplayMediaHost implements RecordingMediaHost {
  private readonly _mediaDevices: MediaDevices | undefined

  constructor(mediaDevices: MediaDevices | undefined = globalThis.navigator?.mediaDevices) {
    this._mediaDevices = mediaDevices
  }

  requestStream(): Promise<MediaStream> {
    if (!this._mediaDevices?.getDisplayMedia)
      return Promise.reject(new Error(RECORDER_SCREEN_UNAVAILABLE))
    return this._mediaDevices.getDisplayMedia(
      RECORDER_DISPLAY_MEDIA_OPTIONS as unknown as DisplayMediaStreamOptions,
    )
  }
}

/** The browser's MediaRecorder for the clip; none where there is none. */
export function browserClipPlatform(): ClipRecorderPlatform | undefined {
  const MediaRecorderClass = globalThis.MediaRecorder as typeof MediaRecorder | undefined
  if (!MediaRecorderClass) return undefined
  return {
    isTypeSupported: (mimeType) => MediaRecorderClass.isTypeSupported(mimeType),
    create: (stream, options) => new MediaRecorderClass(stream, options),
  }
}

export type BrowserRecorderSourcesOptions = {
  /** The live connection's state, as the diagnostics overlay shows it. */
  wsState?: () => string | undefined
  /** Keep request and response bodies: only when the person ticked them in. */
  networkBodies?: boolean
  /**
   * The route shown, which page changes name in place of a page loaded from the disk (the packaged
   * desktop); the app's root when left out.
   */
  route?: () => string
  /** The page's address; the window's when left out. */
  location?: { protocol: string; href: string }
  /** rrweb's recorder; rrweb's own when left out. */
  record?: RrwebRecord
}

function heapMb(): number | undefined {
  const memory = (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory
  return memory ? Math.round(memory.usedJSHeapSize / (1024 * 1024)) : undefined
}

/** Every stream a browser recording keeps: page changes, console, network, errors and diagnostics. */
export function browserRecorderSources(
  options: BrowserRecorderSourcesOptions = {},
): RecorderSource[] {
  return [
    new DomRecorderSource(options.record ?? (record as unknown as RrwebRecord), () =>
      localAddressOf(options.location ?? window.location, options.route?.() ?? RECORDER_LOCAL_ROOT),
    ),
    new ConsoleRecorderSource(console),
    new NetworkRecorderSource(recordingTaps, { bodies: options.networkBodies === true }),
    new ErrorsRecorderSource(window, recordingTaps),
    new DiagnosticsRecorderSource({
      requestFrame: (callback) => window.requestAnimationFrame(callback),
      cancelFrame: (handle) => window.cancelAnimationFrame(handle),
      heapMb,
      wsState: () => options.wsState?.(),
      setInterval: (callback, ms) => setInterval(callback, ms),
      clearInterval: (handle) => clearInterval(handle),
    }),
  ]
}

/** Overseer's own screen as a recording names it: its address and title now. */
export function overseerRecordingSource(): RecordingSource {
  const { pathname, search, hash } = window.location
  return { kind: 'overseer', path: `${pathname}${search}${hash}`, title: document.title }
}
