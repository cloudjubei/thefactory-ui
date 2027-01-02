import type { ReactNode } from 'react'
import { View } from 'react-native'
import { GOAL_LOOP_COPY, type GoalRoundPanel, type UseGoalLoop } from '../../../headless'
import { nativeRadii, nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { IconChevronLeft, IconChevronRight } from '../../icons'
import IconButton from '../../primitives/IconButton'
import CostChip from '../chips/CostChip'
import DurationChip from '../chips/DurationChip'
import ToneBadge from '../chips/ToneBadge'
import GoalLoopLink from './GoalLoopLink'
import GoalLoopPanelFrame from './GoalLoopPanelFrame'
import GoalLoopText from './GoalLoopText'
import GoalRoundProof from './GoalRoundProof'

export type GoalRoundPanelViewProps = {
  round: GoalRoundPanel
} & Pick<UseGoalLoop, 'openRound' | 'closePanel' | 'diffOf' | 'readDiff'>

const WORDS = GOAL_LOOP_COPY.round
/** The most a goal's measure takes of its row, so that its number always has room. */
const LABEL_SHARE = '60%'

function StepTo({
  label,
  to,
  onOpen,
  children,
}: {
  label: string
  to: number | undefined
  onOpen: (n: number) => void
  children: ReactNode
}) {
  return (
    <IconButton
      accessibilityLabel={label}
      disabled={to === undefined}
      onPress={() => {
        if (to !== undefined) onOpen(to)
      }}
    >
      {children}
    </IconButton>
  )
}

function StepDot({ state }: { state: GoalRoundPanel['steps'][number]['state'] }) {
  const { theme, status } = useNativeTheme()
  const fill = {
    done: status.done.bg,
    bad: status.stuck.bg,
    now: status.running.bg,
    paused: theme.text.secondary,
  }
  return (
    <View
      style={{
        width: 9,
        height: 9,
        borderRadius: nativeRadii.round,
        ...(state === 'off'
          ? { borderWidth: 1.5, borderColor: theme.border.strong }
          : { backgroundColor: fill[state] }),
      }}
    />
  )
}

/** Native peer of web's `GoalRoundPanelView`: one ended round, its result and why, the steps it took, and what it shows for itself. */
export default function GoalRoundPanelView({
  round,
  openRound,
  closePanel,
  diffOf,
  readDiff,
}: GoalRoundPanelViewProps) {
  const { theme } = useNativeTheme()
  const { repairs } = round
  const facts = [
    [round.measure, round.number],
    [WORDS.why, round.why],
  ]
  return (
    <GoalLoopPanelFrame
      title={round.title}
      pill={<ToneBadge tone={round.tone} label={round.resultLabel} />}
      onClose={closePanel}
      contentKey={round.n}
      actions={
        <>
          <StepTo label={WORDS.earlier} to={round.earlier} onOpen={openRound}>
            <IconChevronLeft size={16} color={theme.text.secondary} />
          </StepTo>
          <StepTo label={WORDS.later} to={round.later} onOpen={openRound}>
            <IconChevronRight size={16} color={theme.text.secondary} />
          </StepTo>
        </>
      }
    >
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: nativeSpace[2] }}>
        <GoalLoopText tone="muted">
          {repairs ? `${round.meta} · ${repairs.lead}` : round.meta}
        </GoalLoopText>
        {repairs ? (
          <GoalLoopLink label={repairs.name} onPress={() => openRound(repairs.n)} />
        ) : null}
      </View>
      <GoalLoopText accessibilityRole="header" size={17} weight="600">
        {round.tried}
      </GoalLoopText>
      <View
        style={{
          borderRadius: nativeRadii[3],
          borderWidth: 1,
          borderColor: theme.border.subtle,
        }}
      >
        {facts.map(([label, value], at) => (
          <View
            key={label}
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              gap: nativeSpace[6],
              paddingHorizontal: nativeSpace[6],
              paddingVertical: nativeSpace[4],
              ...(at > 0 ? { borderTopWidth: 1, borderTopColor: theme.border.subtle } : {}),
            }}
          >
            <GoalLoopText tone="secondary" style={{ flexShrink: 1, maxWidth: LABEL_SHARE }}>
              {label}
            </GoalLoopText>
            <GoalLoopText weight="700" style={{ flex: 1, textAlign: 'right' }}>
              {value}
            </GoalLoopText>
          </View>
        ))}
      </View>
      <View style={{ gap: nativeSpace[3] }}>
        {round.steps.map((step) => (
          <View
            key={step.name}
            style={{ flexDirection: 'row', alignItems: 'center', gap: nativeSpace[4] }}
          >
            <StepDot state={step.state} />
            <GoalLoopText tone={step.state === 'off' ? 'muted' : 'primary'}>
              {step.label}
            </GoalLoopText>
          </View>
        ))}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: nativeSpace[3] }}>
        <DurationChip label={round.duration} />
        <CostChip label={round.cost} />
      </View>
      <GoalRoundProof round={round} diffOf={diffOf} readDiff={readDiff} />
      <GoalLoopText size={12} tone="muted">
        {round.note}
      </GoalLoopText>
    </GoalLoopPanelFrame>
  )
}
