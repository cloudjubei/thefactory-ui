import { useEffect, useRef } from 'react'
import { DESIGN_PLAYGROUND_BUSY_ATTRIBUTE } from 'thefactory-tools/constants'

/** How long a page stays marked after its last change, so what that change led to is drawn. */
export const PAGE_DRAWN_MS = 200

/** One reason a page is busy: `done` ends it once the change is drawn, `drop` at once. */
export type PageHold = { done: () => void; drop: () => void }

let holds = 0

/**
 * Marks the page as one that will still change, so a capture of it waits. The
 * mark goes with the last hold on it, so helpers that overlap work together.
 */
export function holdPageBusy(): PageHold {
  const page = document.documentElement
  let held = true
  let drawn: ReturnType<typeof setTimeout> | undefined
  holds += 1
  page.setAttribute(DESIGN_PLAYGROUND_BUSY_ATTRIBUTE, '')
  const drop = () => {
    clearTimeout(drawn)
    if (!held) return
    held = false
    holds -= 1
    if (holds === 0) page.removeAttribute(DESIGN_PLAYGROUND_BUSY_ATTRIBUTE)
  }
  return {
    drop,
    done: () => {
      if (held) drawn ??= setTimeout(drop, PAGE_DRAWN_MS)
    },
  }
}

/** Does something to the page after `ms`, busy until then. Answers how to call it off. */
export function busyTimeout(run: () => void, ms: number): () => void {
  const hold = holdPageBusy()
  const timer = setTimeout(() => {
    run()
    hold.done()
  }, ms)
  return () => {
    clearTimeout(timer)
    hold.drop()
  }
}

/** Takes a step every `ms` until `step` says nothing is left, busy until then. Answers how to call it off. */
export function busyInterval(step: () => boolean, ms: number): () => void {
  const hold = holdPageBusy()
  const timer = setInterval(() => {
    if (!step()) return
    clearInterval(timer)
    hold.done()
  }, ms)
  return () => {
    clearInterval(timer)
    hold.drop()
  }
}

/** Keeps the page busy until `work` settles, and answers as it does. */
export function busyWhile<T>(work: Promise<T>): Promise<T> {
  return work.finally(holdPageBusy().done)
}

/** Keeps the page busy while `pending`. */
export function usePageBusy(pending: boolean): void {
  const hold = useRef<PageHold>(undefined)
  useEffect(() => {
    if (pending) {
      hold.current?.drop()
      hold.current = holdPageBusy()
    } else hold.current?.done()
  }, [pending])
  useEffect(() => () => hold.current?.drop(), [])
}
