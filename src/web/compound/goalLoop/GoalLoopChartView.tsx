import { useMemo, useState, type MouseEvent } from 'react'
import {
  GOAL_LOOP_CHART_COMPACT_BELOW,
  GOAL_LOOP_CHART_HEIGHTS,
  GOAL_LOOP_COPY,
  goalLoopChartLayout,
  goalLoopChartRoundAt,
  type GoalLoopChart,
  type GoalRoundShown,
} from '../../../headless'
import { useElementSize } from '../chat/signoff/useElementSize'

export type GoalLoopChartViewProps = {
  chart: GoalLoopChart
  onOpenRound: (n: number) => void
}

const MARK_RADIUS = 4.5
const MARK_RADIUS_HOVERED = 6
const CROSS_ARM = 3.5
const PAUSE_GAP = 2.2
const TIP_WIDTH = 240
const TICK_CLASS = 'fill-(--text-muted) text-[11px] tabular-nums'

/** A round's mark on the chart: its shape and its colour both say how it stands. */
function ChartMark({
  x,
  y,
  result,
  r = MARK_RADIUS,
}: {
  x: number
  y: number
  result: GoalRoundShown
  r?: number
}) {
  if (result === 'kept') {
    return (
      <circle
        cx={x}
        cy={y}
        r={r}
        fill="var(--status-done-soft-fg)"
        stroke="var(--surface-raised)"
        strokeWidth="1.5"
      />
    )
  }
  if (result === 'void') {
    return (
      <circle
        cx={x}
        cy={y}
        r={r - 0.5}
        fill="var(--surface-raised)"
        stroke="var(--status-stuck-soft-fg)"
        strokeWidth="1.5"
        strokeDasharray="2 2"
      />
    )
  }
  if (result === 'paused') {
    return (
      <>
        <rect
          x={x - PAUSE_GAP}
          y={y - 2}
          width={2 * PAUSE_GAP}
          height={4}
          fill="var(--surface-raised)"
        />
        <path
          d={`M${x - PAUSE_GAP} ${y - r + 1}v${2 * r - 2}M${x + PAUSE_GAP} ${y - r + 1}v${2 * r - 2}`}
          stroke="var(--text-secondary)"
          strokeWidth="2.4"
          strokeLinecap="round"
          fill="none"
        />
      </>
    )
  }
  const arm = CROSS_ARM + (r - MARK_RADIUS)
  return (
    <path
      d={`M${x - arm} ${y - arm}l${2 * arm} ${2 * arm}M${x + arm} ${y - arm}l${-2 * arm} ${2 * arm}`}
      stroke="var(--text-muted)"
      strokeWidth="1.8"
      strokeLinecap="round"
      fill="none"
    />
  )
}

/**
 * The loop's number over time: a step down for every kept round, the others'
 * marks where they measured, the target, and the time since the last look
 * tinted. The round nearest the pointer says what it was, and opens on a click.
 */
export default function GoalLoopChartView({ chart, onOpenRound }: GoalLoopChartViewProps) {
  const [frame, setFrame] = useState<HTMLDivElement | null>(null)
  const [hovered, setHovered] = useState<number>()
  const width = useElementSize(frame)?.w
  const compact = width !== undefined && width < GOAL_LOOP_CHART_COMPACT_BELOW
  const height = GOAL_LOOP_CHART_HEIGHTS[compact ? 'compact' : 'wide']
  const layout = useMemo(
    () => (width ? goalLoopChartLayout(chart, { width, height, compact }) : undefined),
    [chart, width, height, compact],
  )
  const point = chart.points.find((p) => p.n === hovered)
  const mark = layout?.marks.find((m) => m.n === hovered)
  const onMove = (e: MouseEvent<SVGSVGElement>) => {
    if (layout)
      setHovered(
        goalLoopChartRoundAt(layout, e.clientX - e.currentTarget.getBoundingClientRect().left),
      )
  }
  return (
    <div className="mx-4 pb-3 @max-[521px]:mx-3">
      <div ref={setFrame} className="relative" style={{ height }}>
        {layout ? (
          <svg
            width={layout.width}
            height={height}
            role="img"
            aria-label={chart.spoken}
            className={`block overflow-visible ${point ? 'cursor-pointer' : ''}`}
            onMouseMove={onMove}
            onMouseLeave={() => setHovered(undefined)}
            onClick={() => point && onOpenRound(point.n)}
          >
            {layout.look ? (
              <rect
                x={layout.look.x}
                y={layout.plot.top}
                width={layout.look.width}
                height={layout.plot.bottom - layout.plot.top}
                fill="var(--accent-soft-bg)"
                opacity="0.6"
              />
            ) : null}
            {layout.grid.map((line) => (
              <g key={line.label}>
                <line
                  x1={layout.plot.left}
                  x2={layout.plot.right}
                  y1={line.y}
                  y2={line.y}
                  stroke="var(--border-subtle)"
                />
                <text
                  x={layout.plot.left - 8}
                  y={line.y + 4}
                  textAnchor="end"
                  className={TICK_CLASS}
                >
                  {line.label}
                </text>
              </g>
            ))}
            {layout.days.map((day) => (
              <text
                key={day.x}
                x={day.x}
                y={height - 7}
                textAnchor={day.first ? 'start' : 'middle'}
                className={TICK_CLASS}
              >
                {day.label}
              </text>
            ))}
            <line
              x1={layout.plot.left}
              x2={layout.plot.right}
              y1={layout.targetY}
              y2={layout.targetY}
              stroke="var(--text-muted)"
              strokeDasharray="5 4"
            />
            {layout.look ? (
              <>
                <line
                  x1={layout.look.x}
                  x2={layout.look.x}
                  y1={layout.plot.top - 2}
                  y2={layout.plot.bottom}
                  stroke="var(--accent-primary)"
                />
                <text
                  x={layout.look.x}
                  y={layout.plot.top - 9}
                  textAnchor={compact ? 'end' : 'middle'}
                  className="fill-(--accent-soft-fg) text-[11px] font-semibold"
                >
                  {GOAL_LOOP_COPY.look.mark}
                </text>
              </>
            ) : null}
            {mark ? (
              <line
                x1={mark.x}
                x2={mark.x}
                y1={layout.plot.top}
                y2={layout.plot.bottom}
                stroke="var(--border-strong)"
              />
            ) : null}
            <path
              d={layout.line}
              fill="none"
              stroke="var(--status-done-soft-fg)"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            {layout.marks.map((m) => (
              <ChartMark
                key={m.n}
                x={m.x}
                y={m.y}
                result={m.result}
                r={m.n === hovered ? MARK_RADIUS_HOVERED : MARK_RADIUS}
              />
            ))}
            {layout.ends.map((end) => (
              <text
                key={end.text}
                x={end.x}
                y={end.y}
                className={`text-[12px] ${end.now ? 'fill-(--text-primary) font-bold' : 'fill-(--text-secondary)'}`}
              >
                {end.text}
              </text>
            ))}
          </svg>
        ) : null}
        {layout && point && mark ? (
          <div
            className="ui-tooltip pointer-events-none flex flex-col gap-0.5 text-[12px] leading-4"
            style={{
              zIndex: 5,
              width: Math.min(TIP_WIDTH, layout.width),
              left: Math.min(
                Math.max(mark.x - TIP_WIDTH / 2, 0),
                Math.max(0, layout.width - TIP_WIDTH),
              ),
              top: Math.min(mark.y + 14, height - 40),
            }}
          >
            <b>{point.title}</b>
            <div>{point.tried}</div>
            <div className="text-(--text-muted)">{point.line}</div>
          </div>
        ) : null}
      </div>
      {chart.legend.length > 0 ? (
        <div className="flex flex-wrap gap-x-4 gap-y-1 pt-1.5 text-[12px] text-(--text-secondary)">
          {chart.legend.map((entry) => (
            <span key={entry.result} className="inline-flex items-center gap-1.5">
              <svg width="12" height="12" aria-hidden>
                <ChartMark x={6} y={6} result={entry.result} />
              </svg>
              {entry.text}
            </span>
          ))}
        </div>
      ) : null}
    </div>
  )
}
