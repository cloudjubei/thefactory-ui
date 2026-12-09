import type { RecordingTap, RecordingTapListener } from '../utils/recorderTypes'

/**
 * Where the API client, the live connection and the screens' error boundaries
 * report what a recording keeps: HTTP exchanges, WebSocket frames and render
 * errors. Nothing is built unless a recorder listens. A muted address (the
 * recorder's own uploads) is never reported.
 */
export class RecordingTaps {
  private readonly _listeners = new Set<RecordingTapListener>()
  private readonly _muted = new Map<string, number>()

  listen(listener: RecordingTapListener): () => void {
    this._listeners.add(listener)
    return () => {
      this._listeners.delete(listener)
    }
  }

  listening(): boolean {
    return this._listeners.size > 0
  }

  /** Stop reporting requests whose address holds `urlPart` until the returned release is called. */
  mute(urlPart: string): () => void {
    this._muted.set(urlPart, (this._muted.get(urlPart) ?? 0) + 1)
    let released = false
    return () => {
      if (released) return
      released = true
      const left = (this._muted.get(urlPart) ?? 1) - 1
      if (left > 0) this._muted.set(urlPart, left)
      else this._muted.delete(urlPart)
    }
  }

  emit(tap: RecordingTap): void {
    if (this._listeners.size === 0) return
    if (tap.kind === 'http' && this._isMuted(tap.url)) return
    for (const listener of [...this._listeners]) {
      try {
        listener(tap)
      } catch {
        continue
      }
    }
  }

  private _isMuted(url: string): boolean {
    for (const part of this._muted.keys()) if (url.includes(part)) return true
    return false
  }
}

/** The app's one set of taps: what the API client, live connection and error boundaries report to a running recorder. */
export const recordingTaps = new RecordingTaps()
