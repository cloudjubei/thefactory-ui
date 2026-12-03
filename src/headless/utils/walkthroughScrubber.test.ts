import { describe, expect, it } from 'vitest'

import {
  walkthroughScrubber,
  walkthroughScrubSeconds,
  walkthroughScrubStep,
} from './walkthroughScrubber'

const beats = [
  { atSec: 28, label: 'Saves the change' },
  { atSec: 0, label: '  Opens the chats list  ' },
  { atSec: 12, label: 'Scrolls back' },
]

describe('walkthroughScrubber', () => {
  it('is absent when nothing usable was filed', () => {
    expect(walkthroughScrubber(undefined, 0, 40)).toBeUndefined()
    expect(walkthroughScrubber([], 0, 40)).toBeUndefined()
    expect(
      walkthroughScrubber(
        [
          { atSec: 1, label: '   ' },
          { atSec: Number.NaN, label: 'Missing' },
          { atSec: -2, label: 'Before the start' },
        ],
        0,
        40,
      ),
    ).toBeUndefined()
  })

  it('lays the filed beats out in time order, labels trimmed', () => {
    const view = walkthroughScrubber(beats, 0, 40)
    expect(view?.marks.map((mark) => [mark.time, mark.label, mark.percent])).toEqual([
      ['00:00', 'Opens the chats list', 0],
      ['00:12', 'Scrolls back', 30],
      ['00:28', 'Saves the change', 70],
    ])
    expect(view?.atTime).toBe('00:00')
    expect(view?.durationTime).toBe('00:40')
    expect(view?.current?.label).toBe('Opens the chats list')
  })

  it('marks the latest beat the playhead has reached', () => {
    expect(walkthroughScrubber(beats, 12, 40)?.current?.label).toBe('Scrolls back')
    expect(walkthroughScrubber(beats, 11.9, 40)?.current?.label).toBe('Opens the chats list')
    expect(walkthroughScrubber(beats, 11.96, 40)?.current?.label).toBe('Scrolls back')
    expect(walkthroughScrubber(beats, 40, 40)?.current?.label).toBe('Saves the change')
  })

  it('holds a beat past the end on the bar, and waits to place marks until the length is known', () => {
    const placed = walkthroughScrubber([{ atSec: 90, label: 'After' }], 10, 40)
    expect(placed?.marks[0]?.percent).toBe(100)
    expect(placed?.playheadPercent).toBe(25)

    const waiting = walkthroughScrubber(beats, 12, 0)
    expect(waiting?.durationSec).toBeUndefined()
    expect(waiting?.marks.every((mark) => mark.percent === undefined)).toBe(true)
    expect(waiting?.current?.label).toBe('Scrolls back')
    expect(walkthroughScrubber(beats, 12, Number.NaN)?.playheadPercent).toBeUndefined()
  })
})

describe('walkthroughScrubSeconds', () => {
  it('turns a point on the bar into a moment, and keeps a bad point at the start', () => {
    expect(walkthroughScrubSeconds(0.25, 40)).toBe(10)
    expect(walkthroughScrubSeconds(1.4, 40)).toBe(40)
    expect(walkthroughScrubSeconds(-0.2, 40)).toBe(0)
    expect(walkthroughScrubSeconds(Number.NaN, 40)).toBe(0)
    expect(walkthroughScrubSeconds(0.5, 0)).toBeUndefined()
  })
})

describe('walkthroughScrubStep', () => {
  it('steps a second, or five, and stays inside the recording', () => {
    expect(walkthroughScrubStep(10, 40, 1, false)).toBe(11)
    expect(walkthroughScrubStep(10, 40, 1, true)).toBe(15)
    expect(walkthroughScrubStep(0, 40, -1, false)).toBe(0)
    expect(walkthroughScrubStep(39, 40, 1, true)).toBe(40)
    expect(walkthroughScrubStep(1, 0, 1, false)).toBeUndefined()
  })
})
