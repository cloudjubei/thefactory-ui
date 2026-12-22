import { useCallback, useEffect, useRef, useState } from 'react'

import { SUPERVISOR_CAUSE_UNDO_MS } from '../utils/supervisorCauseAskConstants'

export type UseDeferredAnswer<T> = {
  /** The answer shown as given: on its way until the undo window closes, then sent. */
  given: T | undefined
  /** Give an answer: shown at once, sent once the window closes unless undone. */
  give: (value: T) => void
  /** Take the answer back while its window is open: nothing is sent. */
  undo: () => void
  /** The window is still open. */
  undoable: boolean
}

/**
 * An answer that applies at once on screen and is sent after `delayMs`,
 * Undo taking it back meanwhile: a second answer replaces the first and
 * starts the window again; leaving sends what was given.
 */
export function useDeferredAnswer<T>(
  send: (value: T) => void,
  delayMs: number = SUPERVISOR_CAUSE_UNDO_MS,
): UseDeferredAnswer<T> {
  const [given, setGiven] = useState<T | undefined>(undefined)
  const [undoable, setUndoable] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const pending = useRef<{ value: T } | undefined>(undefined)
  const sendRef = useRef(send)
  sendRef.current = send

  const flush = useCallback(() => {
    if (timer.current) clearTimeout(timer.current)
    timer.current = undefined
    const value = pending.current
    pending.current = undefined
    setUndoable(false)
    if (value) sendRef.current(value.value)
  }, [])

  useEffect(() => flush, [flush])

  const give = useCallback(
    (value: T) => {
      if (timer.current) clearTimeout(timer.current)
      pending.current = { value }
      setGiven(value)
      setUndoable(true)
      timer.current = setTimeout(flush, delayMs)
    },
    [delayMs, flush],
  )

  const undo = useCallback(() => {
    if (!pending.current) return
    if (timer.current) clearTimeout(timer.current)
    timer.current = undefined
    pending.current = undefined
    setGiven(undefined)
    setUndoable(false)
  }, [])

  return { given, give, undo, undoable }
}
