import type { GoalLoopView } from 'thefactory-tools/types'
import {
  goalCapital,
  goalDay,
  goalNumber,
  goalRoundTried,
  goalStamp,
  goalTime,
} from './goalLoopFormat'
import { goalPausedStep } from './goalLoopPaused'
import {
  GOAL_LOOP_CHART_DAY_GAP,
  GOAL_LOOP_CHART_END_GAP,
  GOAL_LOOP_CHART_END_ROOM,
  GOAL_LOOP_CHART_END_ROOM_AT_MARK,
  GOAL_LOOP_CHART_HOUR_GAP,
  GOAL_LOOP_CHART_MARGINS,
  GOAL_LOOP_CHART_MIN_PLOT,
  GOAL_LOOP_CHART_PAUSE_GAP,
  GOAL_LOOP_COPY,
  GOAL_ROUND_RESULTS,
  GOAL_ROUNDS_IN_ORDER,
} from './goalLoopViewConstants'
import type {
  GoalLoopChart,
  GoalLoopChartLayout,
  GoalLoopChartPoint,
  GoalLoopLook,
} from './goalLoopViewTypes'

const HOUR_MS = 60 * 60_000
const DAY_MS = 24 * HOUR_MS
const DAYS_FROM = 2
const VALUE_PAD = 0.09
const VALUE_TICKS = 4
const VALUE_STEPS = [1, 2, 2.5, 5, 10]
const HOUR_STEPS = [1, 2, 3, 6, 12, 24]
const LABEL_BASELINE = 4

function dayStart(at: number, plusDays = 0): number {
  const day = new Date(at)
  return new Date(day.getFullYear(), day.getMonth(), day.getDate() + plusDays).getTime()
}

/** Where the chart ends: now, or a loop that is over at its last round. */
function untilOf(loop: GoalLoopView, points: readonly GoalLoopChartPoint[], now: number): number {
  const over = loop.state === 'stopped' || loop.state === 'ended' || loop.state === 'reached'
  const last = points[points.length - 1]
  return Math.max(over && last ? last.at : now, loop.startedAt + 1)
}

/** A loop's numbers over time: the kept level, and the mark of every round that ended or stands still. Pure. */
export function goalLoopChart(
  loop: GoalLoopView,
  { now, look }: { now: number; look?: GoalLoopLook | undefined },
): GoalLoopChart {
  let kept = loop.start
  const points = [...loop.rounds]
    .sort((a, b) => a.n - b.n)
    .flatMap((round): GoalLoopChartPoint[] => {
      const { paused } = round
      const result = round.result ?? (paused && 'paused')
      if (!result) return []
      const at = round.endedAt ?? paused?.since ?? round.startedAt
      const why =
        result === 'paused'
          ? goalCapital(GOAL_LOOP_COPY.paused.at(goalPausedStep(round)))
          : round.why
      if (result === 'kept') kept = round.after ?? kept
      const level = kept ?? round.before
      const label = GOAL_ROUND_RESULTS[result].label
      return [
        {
          n: round.n,
          at,
          result,
          value: round.after ?? level,
          level,
          title: `${GOAL_LOOP_COPY.roundName(round.n)} · ${label}`,
          tried: goalRoundTried(round),
          line: `${why} · ${goalStamp(at)}`,
        },
      ]
    })
  const until = untilOf(loop, points, now)
  const days = (until - loop.startedAt) / DAY_MS
  const from = days < DAYS_FROM ? loop.startedAt : dayStart(loop.startedAt)
  return {
    ...(loop.start !== undefined ? { start: { at: loop.startedAt, value: loop.start } } : {}),
    ...(loop.now !== undefined ? { now: loop.now } : {}),
    target: loop.target,
    points,
    ...(look && look.at > from && look.at < until ? { look: look.at } : {}),
    from,
    until,
    legend: GOAL_ROUNDS_IN_ORDER.map((result) => ({
      result,
      count: points.filter((point) => point.result === result).length,
    }))
      .filter(({ count }) => count > 0)
      .map(({ result, count }) => ({
        result,
        text: GOAL_LOOP_COPY.chart.legend(GOAL_ROUND_RESULTS[result].label, count),
      })),
    spoken: GOAL_LOOP_COPY.chart.spoken(
      loop.measure,
      goalNumber(loop.now),
      goalNumber(loop.target),
    ),
  }
}

/** Round numbers between two values, whole ones only: the goal's number counts tests. */
function valueTicks(low: number, high: number): number[] {
  const raw = (high - low) / VALUE_TICKS
  const size = 10 ** Math.floor(Math.log10(raw))
  const step = Math.max(1, Math.ceil(VALUE_STEPS.find((s) => s * size >= raw)! * size))
  const ticks: number[] = []
  for (let value = Math.max(0, Math.ceil(low / step)) * step; value <= high; value += step) {
    ticks.push(value)
  }
  return ticks
}

function timeTicks(
  { from, until }: GoalLoopChart,
  width: number,
  x: (at: number) => number,
): GoalLoopChartLayout['days'] {
  const perMs = width / (until - from)
  if (until - from < DAYS_FROM * DAY_MS) {
    const step = HOUR_STEPS.find((h) => h * HOUR_MS * perMs >= GOAL_LOOP_CHART_HOUR_GAP) ?? 24
    const ticks: GoalLoopChartLayout['days'] = []
    const day = dayStart(from)
    for (let at = day; at <= until; at += step * HOUR_MS) {
      if (at >= from) ticks.push({ x: x(at), label: goalTime(at), first: false })
    }
    return ticks
  }
  const stride = Math.max(1, Math.ceil(GOAL_LOOP_CHART_DAY_GAP / (DAY_MS * perMs)))
  const ticks: GoalLoopChartLayout['days'] = []
  let month: number | undefined
  for (let day = 0; ; day += stride) {
    const at = dayStart(from, day)
    if (at > until) return ticks
    const date = new Date(at)
    const label = date.getMonth() === month ? String(date.getDate()) : goalDay(at)
    month = date.getMonth()
    ticks.push({ x: x(at), label, first: day === 0 })
  }
}

/** The chart in one size, the same on every client: only the drawing is a platform's own. Pure. */
export function goalLoopChartLayout(
  chart: GoalLoopChart,
  { width, height, compact = false }: { width: number; height: number; compact?: boolean },
): GoalLoopChartLayout {
  const margins = GOAL_LOOP_CHART_MARGINS[compact ? 'compact' : 'wide']
  const plot = {
    left: margins.left,
    right: Math.max(margins.left + GOAL_LOOP_CHART_MIN_PLOT, width - margins.right),
    top: margins.top,
    bottom: height - margins.bottom,
  }
  const values = [
    chart.target,
    ...(chart.start ? [chart.start.value] : []),
    ...(chart.now !== undefined ? [chart.now] : []),
    ...chart.points.map((point) => point.value),
  ]
  const min = Math.min(...values)
  const max = Math.max(...values, min + 1)
  const pad = (max - min) * VALUE_PAD
  const x = (at: number) =>
    plot.left + ((at - chart.from) / (chart.until - chart.from)) * (plot.right - plot.left)
  const y = (value: number) =>
    plot.bottom - ((value - (min - pad)) / (max - min + 2 * pad)) * (plot.bottom - plot.top)

  let level = chart.start?.value
  let line = chart.start ? `M${x(chart.start.at)} ${y(chart.start.value)}` : ''
  if (chart.start) {
    for (const point of chart.points) {
      if (point.result !== 'kept') continue
      line += `H${x(point.at)}V${y(point.value)}`
      level = point.value
    }
    line += `H${plot.right}`
    if (chart.now !== undefined && chart.now !== level) line += `V${y(chart.now)}`
  }

  const words = GOAL_LOOP_COPY.chart
  const marks = chart.points.map(({ n, result, at, value }) => ({
    n,
    result,
    x: x(at),
    y: y(value),
  }))
  const last = marks.at(-1)
  const before = marks.at(-2)
  if (last?.result === 'paused' && before?.y === last.y) {
    last.x = Math.max(last.x, before.x + GOAL_LOOP_CHART_PAUSE_GAP)
  }
  const reach = GOAL_LOOP_CHART_END_ROOM_AT_MARK - GOAL_LOOP_CHART_END_ROOM
  const atEdge = marks.some((mark) => mark.x > plot.right - reach)
  const endX = plot.right + (atEdge ? GOAL_LOOP_CHART_END_ROOM_AT_MARK : GOAL_LOOP_CHART_END_ROOM)
  const ends = [
    ...(chart.now !== undefined
      ? [
          {
            text: compact ? goalNumber(chart.now) : words.now(goalNumber(chart.now)),
            x: endX,
            y: y(chart.now) + LABEL_BASELINE,
            now: true,
          },
        ]
      : []),
    {
      text: words.target(goalNumber(chart.target)),
      x: endX,
      y: y(chart.target) + LABEL_BASELINE,
      now: false,
    },
  ].sort((a, b) => a.y - b.y)
  ends.forEach((end, at) => {
    const above = ends[at - 1]
    if (above) end.y = Math.max(end.y, above.y + GOAL_LOOP_CHART_END_GAP)
  })

  return {
    width,
    height,
    plot,
    line,
    marks,
    grid: valueTicks(min - pad, max + pad).map((value) => ({
      y: y(value),
      label: goalNumber(value),
    })),
    days: timeTicks(chart, plot.right - plot.left, x),
    targetY: y(chart.target),
    ...(chart.look !== undefined
      ? { look: { x: x(chart.look), width: plot.right - x(chart.look) } }
      : {}),
    ends,
  }
}

/** The round whose mark is nearest to a place on the chart. Pure. */
export function goalLoopChartRoundAt(
  { marks }: Pick<GoalLoopChartLayout, 'marks'>,
  x: number,
): number | undefined {
  let best: { n: number; x: number } | undefined
  for (const mark of marks) if (!best || Math.abs(mark.x - x) < Math.abs(best.x - x)) best = mark
  return best?.n
}
