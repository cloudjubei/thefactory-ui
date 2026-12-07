import { describe, expect, it } from 'vitest'

import {
  isKeepingInView,
  keepInViewOnLayout,
  keepInViewStart,
  keepInViewStopped,
} from './keepInView'
import { KEEP_IN_VIEW_SETTLE_MS } from './keepInViewConstants'

describe('keepInView', () => {
  it('keeps a view opened on while the layout settles', () => {
    const state = keepInViewStart(1000, 400)
    expect(isKeepingInView(state, 1000 + KEEP_IN_VIEW_SETTLE_MS)).toBe(true)
    expect(isKeepingInView(state, 1001 + KEEP_IN_VIEW_SETTLE_MS)).toBe(false)
  })

  it('scrolls again when what is above it grows, and remembers where it is', () => {
    const grown = keepInViewOnLayout(keepInViewStart(0, 400), 500, 900)
    expect(grown).toEqual({ state: { startedAt: 0, top: 900, stopped: false }, rescroll: true })
    expect(keepInViewOnLayout(grown.state, 600, 901).rescroll).toBe(false)
    expect(keepInViewOnLayout(keepInViewStart(0), 10, 50).rescroll).toBe(true)
  })

  it('stops once the person scrolls, or the time is up', () => {
    const stopped = keepInViewStopped(keepInViewStart(0, 400))
    expect(keepInViewOnLayout(stopped, 10, 900).rescroll).toBe(false)
    expect(keepInViewStopped(stopped)).toBe(stopped)
    expect(
      keepInViewOnLayout(keepInViewStart(0, 400), KEEP_IN_VIEW_SETTLE_MS + 1, 900).rescroll,
    ).toBe(false)
  })
})
