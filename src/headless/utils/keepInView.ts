import {
  KEEP_IN_VIEW_HARD_MS,
  KEEP_IN_VIEW_MAX_MS,
  KEEP_IN_VIEW_MIN_SHIFT_PX,
} from './keepInViewConstants'
import type { KeepInViewState } from './keepInViewTypes'

/** A view just opened on and scrolled to, its top where it is now. Pure. */
export function keepInViewStart(now: number, top?: number): KeepInViewState {
  return { startedAt: now, scrolledAt: now, ...(top !== undefined ? { top } : {}), stopped: false }
}

/**
 * Whether a view is still being kept in view: the person has not scrolled, the
 * wait after it was last scrolled to has not passed, and neither has the hard
 * limit. Each late load above it that moves it starts the wait again, as a
 * cold open's sections can keep arriving one after another. Pure.
 */
export function isKeepingInView(state: KeepInViewState, now: number): boolean {
  return (
    !state.stopped &&
    now <= state.scrolledAt + KEEP_IN_VIEW_MAX_MS &&
    now <= state.startedAt + KEEP_IN_VIEW_HARD_MS
  )
}

/**
 * After a look at where the view is: whether to scroll to it again — it is
 * still kept and has drifted from where it was last scrolled to — and the
 * state that remembers it. Pure.
 */
export function keepInViewOnLayout(
  state: KeepInViewState,
  now: number,
  top: number,
): { state: KeepInViewState; rescroll: boolean } {
  if (!isKeepingInView(state, now)) return { state, rescroll: false }
  const rescroll = state.top === undefined || Math.abs(top - state.top) >= KEEP_IN_VIEW_MIN_SHIFT_PX
  return { state: rescroll ? { ...state, top, scrolledAt: now } : state, rescroll }
}

/** The person scrolled: the view is no longer kept. Pure. */
export function keepInViewStopped(state: KeepInViewState): KeepInViewState {
  return state.stopped ? state : { ...state, stopped: true }
}
