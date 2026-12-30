import type { ReactNode } from 'react'
import { View } from 'react-native'
import { GOAL_LOOP_COPY, type GoalWorkRow, type GoalWorkRowState } from '../../../headless'
import { nativeRadii, nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { IconCheck, IconPause } from '../../icons'
import Spinner from '../../primitives/Spinner'
import Tooltip from '../../primitives/Tooltip'
import DurationChip from '../chips/DurationChip'
import StatusMarker, { type StatusMarkerProps } from '../process/StatusMarker'
import GoalLoopMeter from './GoalLoopMeter'
import GoalLoopText, { goalLoopLineHeight, type GoalLoopTextProps } from './GoalLoopText'

export interface GoalLoopWorkStepsProps {
  rows: readonly GoalWorkRow[]
}

/** How many lines the agent's words take, whatever their length. */
const SAYS_LINES = 3

const pause = (color: string) => <IconPause size={10} color={color} filled />

const MARK: Record<GoalWorkRowState, Omit<StatusMarkerProps, 'size' | 'label'>> = {
  done: {
    shape: 'solid',
    tone: 'done',
    renderGlyph: (color) => <IconCheck size={10} strokeWidth={3.4} color={color} />,
  },
  now: { shape: 'ring', tone: 'running', spin: true },
  next: { shape: 'dashed', tone: 'queued' },
  void: { shape: 'dashed', tone: 'stuck', tinted: true },
  wait: { shape: 'solid', tone: 'queued', renderGlyph: pause },
  hold: { shape: 'solid', tone: 'on_hold', renderGlyph: pause },
}

const NAME: Record<GoalWorkRowState, Pick<GoalLoopTextProps, 'weight' | 'tone'>> = {
  done: { weight: '500' },
  now: { weight: '600' },
  next: { weight: '500', tone: 'muted' },
  void: { weight: '500' },
  wait: { weight: '600' },
  hold: { weight: '600' },
}

function Took({ row }: { row: GoalWorkRow }): ReactNode {
  if (!row.time) return null
  if (row.state === 'now') return <DurationChip label={row.time} />
  return (
    <GoalLoopText
      size={12}
      tone={row.state === 'next' ? 'muted' : 'secondary'}
      style={{ fontVariant: ['tabular-nums'] }}
    >
      {row.time}
    </GoalLoopText>
  )
}

/** The agent's last words in the same room whatever their length; holding them shows them all. */
function Says({ says }: { says: string }) {
  return (
    <View style={{ gap: 3, paddingTop: nativeSpace[1] }}>
      <GoalLoopText size={12} tone="muted">
        {GOAL_LOOP_COPY.work.agent.says}
      </GoalLoopText>
      <Tooltip content={says}>
        <GoalLoopText
          numberOfLines={SAYS_LINES}
          style={{ minHeight: SAYS_LINES * goalLoopLineHeight() }}
        >
          {says}
        </GoalLoopText>
      </Tooltip>
    </View>
  )
}

/** What the agent does with its last tool, on one line; holding it shows all of what that is on. */
function Doing({ doing }: { doing: NonNullable<GoalWorkRow['doing']> }) {
  const { status } = useNativeTheme()
  const { text, on } = doing
  const line = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
      <Spinner size={10} color={status.running.bg} />
      <GoalLoopText numberOfLines={1} size={12} tone="secondary" style={{ flex: 1, minWidth: 0 }}>
        {text}
      </GoalLoopText>
    </View>
  )
  return on ? <Tooltip content={on}>{line}</Tooltip> : line
}

function Step({ row, isLast }: { row: GoalWorkRow; isLast: boolean }) {
  const { theme, status } = useNativeTheme()
  const { state, name, pill, detail, bar, usual, says, doing } = row
  return (
    <View
      role="listitem"
      style={{
        flexDirection: 'row',
        gap: nativeSpace[5],
        paddingHorizontal: nativeSpace[8],
        paddingVertical: nativeSpace[3],
      }}
    >
      {isLast ? null : (
        <View
          style={{
            position: 'absolute',
            top: 28,
            bottom: -5,
            left: 25,
            width: 1.5,
            backgroundColor: theme.border.subtle,
          }}
        />
      )}
      <StatusMarker {...MARK[state]} size="step" />
      <View style={{ flex: 1, minWidth: 0, gap: 5 }}>
        <View
          accessible
          accessibilityLabel={[name, row.stateLabel, row.time].filter(Boolean).join(', ')}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: nativeSpace[4],
            minHeight: 20,
          }}
        >
          <GoalLoopText
            {...NAME[state]}
            style={{
              flex: 1,
              minWidth: 0,
              ...(state === 'hold' ? { color: status.on_hold.softFg } : {}),
            }}
          >
            {name}
          </GoalLoopText>
          <Took row={row} />
        </View>
        {pill ? (
          <View
            style={{
              alignSelf: 'flex-start',
              borderRadius: nativeRadii.round,
              backgroundColor: theme.surface.muted,
              paddingHorizontal: nativeSpace[4],
              paddingVertical: 1,
            }}
          >
            <GoalLoopText size={11} weight="600" tone="secondary">
              {pill}
            </GoalLoopText>
          </View>
        ) : null}
        {detail ? <GoalLoopText tone="secondary">{detail}</GoalLoopText> : null}
        {usual ? (
          <View style={{ gap: nativeSpace[2] }}>
            {bar === undefined ? null : (
              <GoalLoopMeter label={usual} share={bar} tone="running" style={{ marginTop: 3 }} />
            )}
            <GoalLoopText size={12} tone="muted">
              {usual}
            </GoalLoopText>
          </View>
        ) : null}
        {says ? <Says says={says} /> : null}
        {doing ? <Doing doing={doing} /> : null}
      </View>
    </View>
  )
}

/** Native peer of web's `GoalLoopWorkSteps`: what the loop does, step by step, with the one at work open. */
export default function GoalLoopWorkSteps({ rows }: GoalLoopWorkStepsProps) {
  const { theme } = useNativeTheme()
  return (
    <View
      role="list"
      style={{
        borderTopWidth: 1,
        borderTopColor: theme.border.subtle,
        paddingVertical: nativeSpace[2],
      }}
    >
      {rows.map((row, at) => (
        <Step key={row.name} row={row} isLast={at === rows.length - 1} />
      ))}
    </View>
  )
}
