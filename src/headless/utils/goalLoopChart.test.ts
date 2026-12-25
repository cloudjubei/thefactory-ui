import { describe, expect, it } from 'vitest'
import { goalLoopChart, goalLoopChartLayout, goalLoopChartRoundAt } from './goalLoopChart'
import {
  GOAL_NOW,
  GOAL_ROUNDS,
  GOAL_T0,
  goalAt,
  goalLoop,
  goalRound,
} from './testUtils/goalLoopFakes'

const SIZE = { width: 700, height: 262 }
const chartOf = (over: Parameters<typeof goalLoop>[0] = {}, now = GOAL_NOW) => {
  const loop = goalLoop(over)
  return goalLoopChart(loop, { now, look: loop.look })
}

describe('goalLoopChart', () => {
  it('keeps the level through a round that was not kept, and marks it at its own number', () => {
    const rounds = [
      goalRound(1, { result: 'kept', after: 17 }),
      goalRound(2, { before: 17, after: 12, why: '3 tests that passed now fail' }),
      goalRound(3, { before: 17, after: undefined, result: 'void' }),
    ]
    const { points } = chartOf({ rounds })
    expect(points.map(({ value, level }) => [value, level])).toEqual([
      [17, 17],
      [12, 17],
      [17, 17],
    ])
  })

  it('stands an unmeasured round on the line as it is now, once earlier keeps were taken off', () => {
    const rounds = [
      goalRound(1, { before: 20, after: 17 }),
      goalRound(2, { before: 17, after: undefined }),
      goalRound(3, { result: 'kept', before: 20, after: 18 }),
      goalRound(4, { before: 18, after: undefined, result: 'void' }),
    ]
    const { points } = chartOf({ rounds, now: 18 })
    expect(points.map(({ value, level }) => [value, level])).toEqual([
      [17, 20],
      [20, 20],
      [18, 18],
      [18, 18],
    ])
  })

  it('says a round in words, dated where it ended', () => {
    expect(chartOf().points[0]).toMatchObject({
      title: 'Round 1 · Kept',
      tried: 'Try 1',
      line: '3 fewer failing · 14 Dec, 20:00',
    })
  })

  it('leaves the round at work out, and counts only the results there are', () => {
    const rounds = [...GOAL_ROUNDS.slice(0, 2), goalRound(3, { result: undefined })]
    const chart = chartOf({ rounds })
    expect(chart.points.map((point) => point.n)).toEqual([1, 2])
    expect(chart.legend.map((entry) => entry.text)).toEqual(['Kept 1', 'Dropped 1'])
  })

  it('runs from the first day’s midnight to now, and a loop that is over to its last round', () => {
    const midnight = new Date(2026, 11, 14).getTime()
    expect(chartOf()).toMatchObject({ from: midnight, until: GOAL_NOW, look: goalAt(25) })
    for (const state of ['stopped', 'ended', 'reached'] as const)
      expect(chartOf({ state }, goalAt(5000)).until).toBe(goalAt(40))
  })

  it('begins a young loop where it began, and never divides by no time', () => {
    const young = chartOf({ rounds: [], look: undefined }, goalAt(3))
    expect(young).toMatchObject({ from: GOAL_T0, until: goalAt(3) })
    expect(young).not.toHaveProperty('look')
    const now = chartOf({ rounds: [] }, GOAL_T0)
    expect(now.until).toBeGreaterThan(now.from)
  })

  it('has no line before the loop read its start', () => {
    const chart = chartOf({ start: undefined, now: undefined, rounds: [] })
    expect(chart).not.toHaveProperty('start')
    expect(goalLoopChartLayout(chart, SIZE)).toMatchObject({ line: '', marks: [] })
    expect(goalLoopChartLayout(chart, SIZE).ends).toHaveLength(1)
  })
})

describe('goalLoopChartLayout', () => {
  it('steps down at each kept round and nowhere else, up to the right edge', () => {
    const layout = goalLoopChartLayout(chartOf(), SIZE)
    const kept = layout.marks.filter((mark) => mark.result === 'kept')
    const steps = [...layout.line.matchAll(/H([\d.]+)V([\d.]+)/g)].map((m) => [+m[1]!, +m[2]!])
    expect(steps).toEqual(kept.map((mark) => [mark.x, mark.y]))
    expect(layout.line.startsWith('M')).toBe(true)
    expect(layout.line.endsWith(`H${layout.plot.right}`)).toBe(true)
  })

  it('ends at the loop’s present number when that is not the last kept one', () => {
    const layout = goalLoopChartLayout(chartOf({ now: 17 }), SIZE)
    expect(layout.line).toMatch(/H582V[\d.]+$/)
  })

  it('puts a lower number lower, and the target under it all', () => {
    const { marks, targetY, plot } = goalLoopChartLayout(chartOf(), SIZE)
    expect(marks[2]!.y).toBeGreaterThan(marks[0]!.y)
    expect(targetY).toBeGreaterThan(marks[2]!.y)
    expect(targetY).toBeLessThan(plot.bottom)
  })

  it('draws whole, rising ticks and nothing below zero', () => {
    for (const over of [
      {},
      { start: 2, now: 1, target: 0, rounds: [] },
      { start: 1200, target: 0 },
    ]) {
      const labels = goalLoopChartLayout(chartOf(over), SIZE).grid.map((line) =>
        Number(line.label.replace(',', '')),
      )
      expect(labels.length).toBeGreaterThan(1)
      expect(labels.length).toBeLessThan(8)
      expect(labels.every((value) => Number.isInteger(value) && value >= 0)).toBe(true)
      expect([...new Set(labels)].sort((a, b) => a - b)).toEqual(labels)
    }
  })

  it('names each day once, the month only where it begins, and fewer on a phone', () => {
    const rounds = [goalRound(1, { endedAt: goalAt(24 * 25) })]
    const chart = chartOf({ rounds }, goalAt(24 * 20))
    const wide = goalLoopChartLayout(chart, { ...SIZE, width: 1200 }).days
    expect(wide[0]).toMatchObject({ label: '14 Dec', first: true, x: 36 })
    expect(wide[1]).toMatchObject({ label: '15', first: false })
    expect(wide.map((day) => day.label)).toContain('1 Jan')
    const phone = goalLoopChartLayout(chart, { width: 330, height: 210, compact: true }).days
    expect(phone.length).toBeLessThan(wide.length)
    for (const [i, day] of phone.entries())
      if (i > 0) expect(day.x - phone[i - 1]!.x).toBeGreaterThanOrEqual(33)
  })

  it('keeps the first day’s name, with its month, clear of the next one at any width', () => {
    const chart = chartOf({}, goalAt(250))
    for (let width = 240; width <= 1200; width += 40) {
      const [first, second] = goalLoopChartLayout(chart, { width, height: 262 }).days
      expect(second!.x - first!.x, `${width} wide`).toBeGreaterThanOrEqual(44)
    }
  })

  it('names hours for a loop that began today', () => {
    const chart = chartOf({ rounds: [], look: undefined }, goalAt(3))
    const { days } = goalLoopChartLayout(chart, SIZE)
    expect(days.map((day) => day.label)).toEqual(['10:00', '11:00', '12:00', '13:00'])
  })

  it('shades from the last look to now', () => {
    const { look, plot } = goalLoopChartLayout(chartOf(), SIZE)
    expect(look!.x + look!.width).toBeCloseTo(plot.right)
    expect(goalLoopChartLayout(chartOf({ look: undefined }), SIZE)).not.toHaveProperty('look')
  })

  it('moves its two words apart where they would touch, on the target too', () => {
    for (const now of [5, 6]) {
      const { ends } = goalLoopChartLayout(chartOf({ now }), SIZE)
      expect(ends.map((end) => end.text)).toEqual([`Now ${now}`, 'Target 5'])
      expect(ends[1]!.y - ends[0]!.y).toBeGreaterThanOrEqual(14)
    }
    const phone = goalLoopChartLayout(chartOf(), { width: 330, height: 210, compact: true })
    expect(phone.ends.map((end) => end.text)).toEqual(['15', 'Target 5'])
  })

  it('keeps its words clear of a mark on the right edge', () => {
    const roomOf = (over: Parameters<typeof goalLoop>[0]) => {
      const { ends, plot } = goalLoopChartLayout(chartOf(over), SIZE)
      expect(new Set(ends.map((end) => end.x)).size).toBe(1)
      return ends[0]!.x - plot.right
    }
    expect(roomOf({})).toBe(8)
    expect(roomOf({ rounds: [] })).toBe(8)
    expect(roomOf({ state: 'stopped' })).toBe(14)
  })

  it('finds the round nearest to a place', () => {
    const layout = goalLoopChartLayout(chartOf(), SIZE)
    expect(goalLoopChartRoundAt(layout, 0)).toBe(1)
    expect(goalLoopChartRoundAt(layout, layout.marks[2]!.x + 3)).toBe(3)
    expect(goalLoopChartRoundAt(layout, 9999)).toBe(4)
    expect(goalLoopChartRoundAt({ marks: [] }, 10)).toBeUndefined()
  })
})
