import { KEEP_IN_VIEW_MIN_SHIFT_PX, KEEP_IN_VIEW_SETTLE_MS } from './keepInViewConstants'
import type { KeepInViewState } from './keepInViewTypes'

/** A view just opened on and scrolled to, its top where it is now. Pure. */
export function keepInViewStart(now: number, top?: number): KeepInViewState {
  return { startedAt: now, ...(top !== undefined ? { top } : {}), stopped: false }
}

/** Whether a view is still being kept in view: the person has not scrolled, and the layout has had its time. Pure. */
export function isKeepingInView(state: KeepInViewState, now: number): boolean {
  return !state.stopped && now - state.startedAt <= KEEP_IN_VIEW_SETTLE_MS
}

/**
 * After the layout changed: whether to scroll to the view again — it is still
 * kept and moved — and where it now is. Pure.
 */
export function keepInViewOnLayout(
  state: KeepInViewState,
  now: number,
  top: number,
): { state: KeepInViewState; rescroll: boolean } {
  const moved = state.top === undefined || Math.abs(top - state.top) >= KEEP_IN_VIEW_MIN_SHIFT_PX
  const rescroll = isKeepingInView(state, now) && moved
  return { state: { ...state, top }, rescroll }
}

/** The person scrolled: the view is no longer kept. Pure. */
export function keepInViewStopped(state: KeepInViewState): KeepInViewState {
  return state.stopped ? state : { ...state, stopped: true }
}
