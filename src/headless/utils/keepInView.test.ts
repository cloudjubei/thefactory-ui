import { describe, expect, it } from 'vitest'

import {
  isKeepingInView,
  keepInViewOnLayout,
  keepInViewStart,
  keepInViewStopped,
} from './keepInView'
import {
  KEEP_IN_VIEW_HARD_MS,
  KEEP_IN_VIEW_MAX_MS,
  KEEP_IN_VIEW_MIN_SHIFT_PX,
} from './keepInViewConstants'

describe('keepInViewStart', () => {
  it('starts with where the view is, when it is known', () => {
    expect(keepInViewStart(1000, 400)).toEqual({
      startedAt: 1000,
      scrolledAt: 1000,
      top: 400,
      stopped: false,
    })
  })

  it('starts with no place before the first look', () => {
    expect(keepInViewStart(1000)).toEqual({ startedAt: 1000, scrolledAt: 1000, stopped: false })
  })
})

describe('isKeepingInView', () => {
  it('keeps the view until the cap, however long nothing moves', () => {
    const state = keepInViewStart(1000, 400)
    expect(isKeepingInView(state, 1000 + 6000)).toBe(true)
    expect(isKeepingInView(state, 1000 + KEEP_IN_VIEW_MAX_MS)).toBe(true)
    expect(isKeepingInView(state, 1001 + KEEP_IN_VIEW_MAX_MS)).toBe(false)
  })

  it('keeps a view that was scrolled to again, until the wait after that scroll', () => {
    const late = keepInViewOnLayout(keepInViewStart(0, 400), 12000, 1900).state
    expect(isKeepingInView(late, 12000 + KEEP_IN_VIEW_MAX_MS)).toBe(true)
    expect(isKeepingInView(late, 12001 + KEEP_IN_VIEW_MAX_MS)).toBe(false)
  })

  it('never keeps a view past the hard limit, however late it was scrolled to', () => {
    const state = { ...keepInViewStart(0, 400), scrolledAt: KEEP_IN_VIEW_HARD_MS - 10 }
    expect(isKeepingInView(state, KEEP_IN_VIEW_HARD_MS)).toBe(true)
    expect(isKeepingInView(state, KEEP_IN_VIEW_HARD_MS + 1)).toBe(false)
  })

  it('stops for good once the person scrolls', () => {
    expect(isKeepingInView(keepInViewStopped(keepInViewStart(0, 400)), 10)).toBe(false)
  })
})

describe('keepInViewOnLayout', () => {
  it('scrolls on the first look, when the place was not known', () => {
    expect(keepInViewOnLayout(keepInViewStart(0), 100, 900)).toEqual({
      state: { startedAt: 0, scrolledAt: 100, top: 900, stopped: false },
      rescroll: true,
    })
  })

  it('leaves a view that has not drifted far enough', () => {
    const state = keepInViewStart(0, 400)
    expect(keepInViewOnLayout(state, 100, 400 + KEEP_IN_VIEW_MIN_SHIFT_PX - 0.5)).toEqual({
      state,
      rescroll: false,
    })
  })

  it('follows a section pushed down by a late load long after the open', () => {
    const late = keepInViewOnLayout(keepInViewStart(0, 400), 6000, 1900)
    expect(late).toEqual({
      state: { startedAt: 0, scrolledAt: 6000, top: 1900, stopped: false },
      rescroll: true,
    })
    expect(keepInViewOnLayout(late.state, 9000, 2400).rescroll).toBe(true)
  })

  it('catches slow growth against where it was last scrolled to, not the last look', () => {
    let state = keepInViewStart(0, 400)
    const looks = [400.9, 401.8, 402.7]
    const scrolls = looks.map((top, i) => {
      const next = keepInViewOnLayout(state, 150 * (i + 1), top)
      state = next.state
      return next.rescroll
    })
    expect(scrolls).toEqual([false, false, true])
    expect(state.top).toBe(402.7)
  })

  it('does nothing after the cap or once the person scrolled', () => {
    const state = keepInViewStart(0, 400)
    expect(keepInViewOnLayout(state, KEEP_IN_VIEW_MAX_MS + 1, 1900)).toEqual({
      state,
      rescroll: false,
    })
    const stopped = keepInViewStopped(state)
    expect(keepInViewOnLayout(stopped, 10, 1900)).toEqual({ state: stopped, rescroll: false })
  })
})

describe('keepInViewStopped', () => {
  it('marks the view as the person’s, once', () => {
    const stopped = keepInViewStopped(keepInViewStart(0, 400))
    expect(stopped.stopped).toBe(true)
    expect(keepInViewStopped(stopped)).toBe(stopped)
  })
})
