import { describe, expect, it } from 'vitest'
import { SCROLL_EDGE_SLACK_PX } from './scrollEdgeConstants'
import { scrollMoreBelow } from './scrollEdge'

describe('scrollMoreBelow', () => {
  it('says there is more below a list taller than its box, scrolled to its top', () => {
    expect(scrollMoreBelow({ scrollTop: 0, clientHeight: 300, scrollHeight: 420 })).toBe(true)
  })

  it('says nothing more once scrolled to the end, within the slack', () => {
    expect(scrollMoreBelow({ scrollTop: 120, clientHeight: 300, scrollHeight: 420 })).toBe(false)
    expect(
      scrollMoreBelow({
        scrollTop: 120 - SCROLL_EDGE_SLACK_PX,
        clientHeight: 300,
        scrollHeight: 420,
      }),
    ).toBe(false)
  })

  it('says nothing more for a list that fits its box', () => {
    expect(scrollMoreBelow({ scrollTop: 0, clientHeight: 300, scrollHeight: 300 })).toBe(false)
  })
})
