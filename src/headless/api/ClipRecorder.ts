import { RECORDING_VIDEO_BITS_PER_SECOND } from 'thefactory-tools/constants'
import { RECORDER_CLIP_TIMESLICE_MS } from '../utils/recorderConstants'
import type { ClipRecorderPlatform, RecordedClip } from '../utils/recorderTypes'
import { clipMimeTypeOf } from '../utils/recorderUtils'

/** The clip of a recording: a screen stream into webm (vp9, else vp8) at the set bitrate. */
export class ClipRecorder {
  private _recorder: MediaRecorder | null = null
  private _mimeType = ''
  private _chunks: Blob[] = []
  private readonly _platform: ClipRecorderPlatform

  constructor(platform: ClipRecorderPlatform) {
    this._platform = platform
  }

  /** Start recording `stream`; false when the browser records no webm. */
  start(stream: MediaStream): boolean {
    const mimeType = clipMimeTypeOf((type) => this._platform.isTypeSupported(type))
    if (!mimeType) return false
    this._mimeType = mimeType
    this._chunks = []
    const recorder = this._platform.create(stream, {
      mimeType,
      videoBitsPerSecond: RECORDING_VIDEO_BITS_PER_SECOND,
    })
    recorder.ondataavailable = (event: BlobEvent) => {
      if (event.data.size > 0) this._chunks.push(event.data)
    }
    recorder.start(RECORDER_CLIP_TIMESLICE_MS)
    this._recorder = recorder
    return true
  }

  /** Stop and hand back the clip; none when nothing was recorded. */
  stop(): Promise<RecordedClip | null> {
    const recorder = this._recorder
    this._recorder = null
    if (!recorder) return Promise.resolve(null)
    const finish = (): RecordedClip => ({
      blob: new Blob(this._chunks, { type: this._mimeType.split(';')[0] }),
      mimeType: this._mimeType,
    })
    if (recorder.state === 'inactive') return Promise.resolve(finish())
    return new Promise((resolve) => {
      recorder.onstop = () => resolve(finish())
      recorder.stop()
    })
  }
}
