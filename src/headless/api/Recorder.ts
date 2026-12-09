import { RECORDING_DEFAULT_MAX_CLIP_MS } from 'thefactory-tools/constants'
import type { RecordingStreamEntries } from 'thefactory-tools/types'
import { RecordingStreamCollector, redactRecording } from 'thefactory-tools/utils'
import { ClipRecorder } from './ClipRecorder'
import type {
  RecorderNow,
  RecorderOptions,
  RecorderResult,
  RecorderSink,
  RecorderState,
  RecordingMediaHost,
} from '../utils/recorderTypes'
import { recordingTimeOf } from '../utils/recorderUtils'

function runStops(stops: readonly (() => void)[]): void {
  for (const stop of stops) {
    try {
      stop()
    } catch {
      continue
    }
  }
}

function stopTracks(media: MediaStream | null): void {
  media?.getTracks().forEach((track) => track.stop())
}

interface RunningRecording {
  origin: number
  buffer: RecordingStreamCollector
  clip: ClipRecorder | null
  media: MediaStream | null
  stops: (() => void)[]
  timer: ReturnType<typeof setTimeout>
}

/**
 * One recording of the app running: the clip of the screen the host hands over,
 * and every source's stream, each entry timed from the clip start. Stopped by
 * the person, at the longest clip, or when the screen share ends. Each entry
 * is redacted with the one recording redaction as it is kept, so the stream
 * caps measure what is sent.
 */
export class Recorder {
  private _state: RecorderState = 'idle'
  private _running: RunningRecording | null = null
  private _stopping: Promise<RecorderResult | null> | null = null
  private _cancelled = false
  private readonly _listeners = new Set<() => void>()
  private readonly _now: RecorderNow
  private readonly _options: RecorderOptions

  constructor(options: RecorderOptions) {
    this._options = options
    this._now = options.now ?? Date.now
  }

  state(): RecorderState {
    return this._state
  }

  subscribe(listener: () => void): () => void {
    this._listeners.add(listener)
    return () => {
      this._listeners.delete(listener)
    }
  }

  /**
   * Start recording. The host is asked for the screen before anything waits, so
   * call this inside the key handler or click that asked for it. With no host,
   * only the streams are recorded. Stopped while the screen is still being
   * picked, nothing is recorded and the picked screen is let go.
   */
  async start(host: RecordingMediaHost | null): Promise<void> {
    if (this._state !== 'idle') throw new Error('A recording is already running.')
    const requested = host ? host.requestStream() : Promise.resolve(null)
    this._cancelled = false
    this._setState('starting')
    let media: MediaStream | null
    try {
      media = await requested
    } catch (err) {
      this._setState('idle')
      throw err
    }
    if (this._cancelled) {
      stopTracks(media)
      this._setState('idle')
      return
    }
    try {
      this._begin(media)
    } catch (err) {
      stopTracks(media)
      this._setState('idle')
      throw err
    }
    this._setState('recording')
  }

  /** Stop and hand back what was recorded; `null` when nothing runs or the screen is still being picked. */
  stop(): Promise<RecorderResult | null> {
    if (this._stopping) return this._stopping
    if (this._state === 'starting') {
      this._cancelled = true
      this._setState('stopping')
      return Promise.resolve(null)
    }
    const running = this._running
    if (!running) return Promise.resolve(null)
    this._setState('stopping')
    this._stopping = this._finish(running).finally(() => {
      this._running = null
      this._stopping = null
      this._setState('idle')
    })
    return this._stopping
  }

  private _begin(media: MediaStream | null): void {
    const sources = this._options.sources
    const origin = this._now()
    const buffer = new RecordingStreamCollector(sources.map((source) => source.stream))
    const sink: RecorderSink = {
      now: this._now,
      push: (stream, at, entry) =>
        buffer.push(
          stream,
          redactRecording({
            t: recordingTimeOf(at, origin),
            ...entry,
          } as RecordingStreamEntries[typeof stream]),
        ),
    }
    const stops: (() => void)[] = []
    let clip: ClipRecorder | null = null
    try {
      if (media && this._options.clip) {
        clip = new ClipRecorder(this._options.clip)
        if (!clip.start(media)) clip = null
      }
      for (const source of sources) stops.push(source.start(sink))
    } catch (err) {
      runStops(stops)
      void clip?.stop()
      throw err
    }
    if (media) {
      const onEnded = () => void this._autoStop()
      for (const track of media.getVideoTracks()) {
        track.addEventListener('ended', onEnded)
        stops.push(() => track.removeEventListener('ended', onEnded))
      }
    }
    const timer = setTimeout(
      () => void this._autoStop(),
      this._options.maxClipMs ?? RECORDING_DEFAULT_MAX_CLIP_MS,
    )
    this._running = { origin, buffer, clip, media, stops, timer }
  }

  private async _autoStop(): Promise<void> {
    if (!this._running || this._stopping) return
    const result = await this.stop()
    if (result) this._options.onAutoStop?.(result)
  }

  private async _finish(running: RunningRecording): Promise<RecorderResult> {
    clearTimeout(running.timer)
    runStops(running.stops)
    const durationMs = Math.max(0, this._now() - running.origin)
    const clip = running.clip ? await running.clip.stop() : null
    stopTracks(running.media)
    return {
      startedAt: new Date(running.origin).toISOString(),
      durationMs,
      clip,
      streams: running.buffer.streams(),
      truncated: running.buffer.truncated(),
    }
  }

  private _setState(state: RecorderState): void {
    if (this._state === state) return
    this._state = state
    for (const listener of [...this._listeners]) listener()
  }
}
