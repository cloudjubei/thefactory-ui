import { useEffect, useMemo, useRef, useState } from 'react'
import { View, type GestureResponderEvent } from 'react-native'
import Svg, { Circle, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg'
import {
  GOAL_LOOP_CHART_COMPACT_BELOW,
  GOAL_LOOP_CHART_HEIGHTS,
  GOAL_LOOP_COPY,
  goalLoopChartLayout,
  goalLoopChartRoundAt,
  type GoalLoopChart,
  type GoalRoundShown,
} from '../../../headless'
import { nativeRadii, nativeShadows, nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import GoalLoopText from './GoalLoopText'

export interface GoalLoopChartViewProps {
  chart: GoalLoopChart
  onOpenRound: (n: number) => void
}

const MARK_RADIUS = 4.5
const MARK_RADIUS_HELD = 6
const CROSS_ARM = 3.5
const PAUSE_GAP = 2.2
const TIP_WIDTH = 240
const TIP_GAP = 14
const HOLD_MS = 300
/** The card's own margin beside the chart: its last words may reach into it. */
const SIDE_ROOM = nativeSpace[6]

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
  const { theme, status } = useNativeTheme()
  if (result === 'kept') {
    return (
      <Circle
        cx={x}
        cy={y}
        r={r}
        fill={status.done.softFg}
        stroke={theme.surface.raised}
        strokeWidth={1.5}
      />
    )
  }
  if (result === 'void') {
    return (
      <Circle
        cx={x}
        cy={y}
        r={r - 0.5}
        fill={theme.surface.raised}
        stroke={status.stuck.softFg}
        strokeWidth={1.5}
        strokeDasharray="2 2"
      />
    )
  }
  if (result === 'paused') {
    return (
      <>
        <Rect
          x={x - PAUSE_GAP}
          y={y - 2}
          width={2 * PAUSE_GAP}
          height={4}
          fill={theme.surface.raised}
        />
        <Path
          d={`M${x - PAUSE_GAP} ${y - r + 1}v${2 * r - 2}M${x + PAUSE_GAP} ${y - r + 1}v${2 * r - 2}`}
          stroke={theme.text.secondary}
          strokeWidth={2.4}
          strokeLinecap="round"
          fill="none"
        />
      </>
    )
  }
  const arm = CROSS_ARM + (r - MARK_RADIUS)
  return (
    <Path
      d={`M${x - arm} ${y - arm}l${2 * arm} ${2 * arm}M${x + arm} ${y - arm}l${-2 * arm} ${2 * arm}`}
      stroke={theme.text.muted}
      strokeWidth={1.8}
      strokeLinecap="round"
      fill="none"
    />
  )
}

/**
 * Native peer of web's `GoalLoopChartView`, drawn from the same layout: a step
 * down for every kept round, the others' marks where they measured, the target,
 * and the time since the last look tinted. A tap opens the round nearest to it;
 * a finger held on the chart says what each round was, as a pointer does on web.
 */
export default function GoalLoopChartView({ chart, onOpenRound }: GoalLoopChartViewProps) {
  const { theme, status } = useNativeTheme()
  const [width, setWidth] = useState<number>()
  const [held, setHeld] = useState<number>()
  const hold = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => () => clearTimeout(hold.current), [])

  const compact = width !== undefined && width < GOAL_LOOP_CHART_COMPACT_BELOW
  const height = GOAL_LOOP_CHART_HEIGHTS[compact ? 'compact' : 'wide']
  const layout = useMemo(
    () => (width ? goalLoopChartLayout(chart, { width, height, compact }) : undefined),
    [chart, width, height, compact],
  )
  const point = chart.points.find((p) => p.n === held)
  const mark = layout?.marks.find((m) => m.n === held)
  const roundAt = (e: GestureResponderEvent) =>
    layout && goalLoopChartRoundAt(layout, e.nativeEvent.locationX)
  const letGo = () => {
    clearTimeout(hold.current)
    setHeld(undefined)
  }
  const tick = { fill: theme.text.muted, fontSize: 11 }
  return (
    <View style={{ marginHorizontal: SIDE_ROOM, paddingBottom: nativeSpace[6] }}>
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel={chart.spoken}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        onStartShouldSetResponder={() => chart.points.length > 0}
        onResponderGrant={(e) => {
          const n = roundAt(e)
          clearTimeout(hold.current)
          hold.current = setTimeout(() => setHeld(n), HOLD_MS)
        }}
        onResponderMove={(e) => {
          if (held !== undefined) setHeld(roundAt(e))
        }}
        onResponderRelease={(e) => {
          const n = held === undefined ? roundAt(e) : undefined
          letGo()
          if (n !== undefined) onOpenRound(n)
        }}
        onResponderTerminationRequest={() => held === undefined}
        onResponderTerminate={letGo}
        style={{ height }}
      >
        {layout ? (
          <View pointerEvents="none">
            <Svg width={layout.width + SIDE_ROOM} height={height}>
              {layout.look ? (
                <Rect
                  x={layout.look.x}
                  y={layout.plot.top}
                  width={layout.look.width}
                  height={layout.plot.bottom - layout.plot.top}
                  fill={theme.accent.softBg}
                  opacity={0.6}
                />
              ) : null}
              {layout.grid.map((line) => (
                <G key={line.label}>
                  <Line
                    x1={layout.plot.left}
                    x2={layout.plot.right}
                    y1={line.y}
                    y2={line.y}
                    stroke={theme.border.subtle}
                  />
                  <SvgText x={layout.plot.left - 8} y={line.y + 4} textAnchor="end" {...tick}>
                    {line.label}
                  </SvgText>
                </G>
              ))}
              {layout.days.map((day) => (
                <SvgText
                  key={day.x}
                  x={day.x}
                  y={height - 7}
                  textAnchor={day.first ? 'start' : 'middle'}
                  {...tick}
                >
                  {day.label}
                </SvgText>
              ))}
              <Line
                x1={layout.plot.left}
                x2={layout.plot.right}
                y1={layout.targetY}
                y2={layout.targetY}
                stroke={theme.text.muted}
                strokeDasharray="5 4"
              />
              {layout.look ? (
                <>
                  <Line
                    x1={layout.look.x}
                    x2={layout.look.x}
                    y1={layout.plot.top - 2}
                    y2={layout.plot.bottom}
                    stroke={theme.accent.primary}
                  />
                  <SvgText
                    x={layout.look.x}
                    y={layout.plot.top - 9}
                    textAnchor={compact ? 'end' : 'middle'}
                    fill={theme.accent.softFg}
                    fontSize={11}
                    fontWeight="600"
                  >
                    {GOAL_LOOP_COPY.look.mark}
                  </SvgText>
                </>
              ) : null}
              {mark ? (
                <Line
                  x1={mark.x}
                  x2={mark.x}
                  y1={layout.plot.top}
                  y2={layout.plot.bottom}
                  stroke={theme.border.strong}
                />
              ) : null}
              <Path
                d={layout.line}
                fill="none"
                stroke={status.done.softFg}
                strokeWidth={2.5}
                strokeLinejoin="round"
              />
              {layout.marks.map((m) => (
                <ChartMark
                  key={m.n}
                  x={m.x}
                  y={m.y}
                  result={m.result}
                  r={m.n === held ? MARK_RADIUS_HELD : MARK_RADIUS}
                />
              ))}
              {layout.ends.map((end) => (
                <SvgText
                  key={end.text}
                  x={end.x}
                  y={end.y}
                  fontSize={12}
                  fill={end.now ? theme.text.primary : theme.text.secondary}
                  fontWeight={end.now ? '700' : '400'}
                >
                  {end.text}
                </SvgText>
              ))}
            </Svg>
          </View>
        ) : null}
        {layout && point && mark ? (
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              zIndex: 5,
              width: Math.min(TIP_WIDTH, layout.width),
              left: Math.min(
                Math.max(mark.x - TIP_WIDTH / 2, 0),
                Math.max(0, layout.width - TIP_WIDTH),
              ),
              ...(mark.y < height / 2
                ? { top: mark.y + TIP_GAP }
                : { bottom: height - mark.y + TIP_GAP }),
              gap: 2,
              borderRadius: nativeRadii[3],
              borderWidth: 1,
              borderColor: theme.border.default,
              backgroundColor: theme.surface.overlay,
              paddingHorizontal: nativeSpace[5],
              paddingVertical: nativeSpace[4],
              ...nativeShadows[2],
            }}
          >
            <GoalLoopText size={12} weight="700">
              {point.title}
            </GoalLoopText>
            <GoalLoopText size={12}>{point.tried}</GoalLoopText>
            <GoalLoopText size={12} tone="muted">
              {point.line}
            </GoalLoopText>
          </View>
        ) : null}
      </View>
      {chart.legend.length > 0 ? (
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            columnGap: nativeSpace[8],
            rowGap: nativeSpace[2],
            paddingTop: nativeSpace[3],
          }}
        >
          {chart.legend.map((entry) => (
            <View
              key={entry.result}
              style={{ flexDirection: 'row', alignItems: 'center', gap: nativeSpace[3] }}
            >
              <Svg width={12} height={12}>
                <ChartMark x={6} y={6} result={entry.result} />
              </Svg>
              <GoalLoopText size={12} tone="secondary">
                {entry.text}
              </GoalLoopText>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  )
}
