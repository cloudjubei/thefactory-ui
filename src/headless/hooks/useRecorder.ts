import { useEffect, useMemo, useRef, useSyncExternalStore } from 'react'
import { Recorder } from '../api/Recorder'
import type {
  RecorderOptions,
  RecorderResult,
  RecorderState,
  RecordingMediaHost,
} from '../utils/recorderTypes'

export type UseRecorder = {
  state: RecorderState
  /**
   * Start recording. Asks the host for the screen before anything waits, so
   * call it inside the key handler or click that asked; with no host only the
   * streams are recorded. Rejects when the screen is refused.
   */
  start: (host: RecordingMediaHost | null) => Promise<void>
  /** Stop and hand back what was recorded; `null` when nothing ran. */
  stop: () => Promise<RecorderResult | null>
}

/**
 * One recorder for the life of the component, made from the options of its
 * first render; a recording still running when it unmounts is stopped.
 * `onAutoStop` is read when it fires, so it may change between renders.
 */
export function useRecorder(options: RecorderOptions): UseRecorder {
  const optionsRef = useRef(options)
  optionsRef.current = options
  const recorder = useMemo(
    () =>
      new Recorder({
        ...optionsRef.current,
        onAutoStop: (result) => optionsRef.current.onAutoStop?.(result),
      }),
    [],
  )
  const state = useSyncExternalStore(
    (listener) => recorder.subscribe(listener),
    () => recorder.state(),
    () => recorder.state(),
  )
  useEffect(() => () => void recorder.stop(), [recorder])
  return useMemo(
    () => ({
      state,
      start: (host) => recorder.start(host),
      stop: () => recorder.stop(),
    }),
    [state, recorder],
  )
}
