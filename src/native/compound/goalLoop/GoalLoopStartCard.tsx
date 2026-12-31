import type { ReactNode } from 'react'
import { Pressable, View } from 'react-native'
import {
  GOAL_LOOP_BUDGET_PLACEHOLDER,
  GOAL_LOOP_COPY,
  type LaunchModelChipSlot,
  type UseGoalLoop,
} from '../../../headless'
import { nativeRadii, nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { Button } from '../../primitives/Button'
import { Input } from '../../primitives/Input'
import GoalAgentsList from './GoalAgentsList'
import GoalLoopCard from './GoalLoopCard'
import GoalLoopLink from './GoalLoopLink'
import GoalLoopText from './GoalLoopText'
import GoalLoopTile from './GoalLoopTile'

export interface GoalLoopStartCardProps {
  start: UseGoalLoop['start']
  /** The app's launch chooser: it picks for one agent of the list alone. */
  renderModelChip?: (slot: LaunchModelChipSlot) => ReactNode
}

const WORDS = GOAL_LOOP_COPY.start
const AGENTS = GOAL_LOOP_COPY.agents

function Labelled({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View style={{ alignItems: 'stretch', gap: nativeSpace[3] }}>
      <GoalLoopText size={12} tone="secondary">
        {label}
      </GoalLoopText>
      {children}
    </View>
  )
}

function StartForm({ start, renderModelChip }: GoalLoopStartCardProps) {
  const { theme, status } = useNativeTheme()
  const { rule } = start.agents
  return (
    <View
      style={{
        gap: nativeSpace[8],
        paddingHorizontal: nativeSpace[8],
        paddingTop: nativeSpace[2],
        paddingBottom: nativeSpace[8],
      }}
    >
      <Labelled label={WORDS.goal}>
        {start.goals.map((goal) => (
          <Pressable
            key={goal.id}
            accessibilityRole="button"
            accessibilityState={{ selected: goal.chosen, disabled: start.busy }}
            disabled={start.busy}
            onPress={() => start.choose(goal.id)}
            style={({ pressed }) => ({
              borderRadius: nativeRadii[3],
              borderWidth: 1,
              borderColor: goal.chosen ? theme.accent.primary : theme.border.default,
              backgroundColor: goal.chosen
                ? theme.accent.softBg
                : pressed
                  ? theme.surface.hover
                  : 'transparent',
              paddingHorizontal: nativeSpace[6],
              paddingVertical: 9,
            })}
          >
            <GoalLoopText weight="700">{goal.name}</GoalLoopText>
            <GoalLoopText size={12} tone="secondary">
              {goal.line}
            </GoalLoopText>
          </Pressable>
        ))}
      </Labelled>
      <View pointerEvents={start.busy ? 'none' : 'auto'}>
        <Labelled label={rule ? AGENTS.titled(AGENTS.title, rule) : WORDS.agent}>
          <GoalAgentsList
            inForm
            list={start.agents}
            {...(renderModelChip ? { renderModelChip } : {})}
          />
        </Labelled>
      </View>
      <Labelled label={WORDS.budget}>
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: nativeSpace[3],
          }}
        >
          <GoalLoopText>$</GoalLoopText>
          <Input
            style={{ width: 110 }}
            keyboardType="decimal-pad"
            accessibilityLabel={WORDS.budget}
            value={start.budget}
            placeholder={GOAL_LOOP_BUDGET_PLACEHOLDER}
            disabled={start.busy}
            onChangeText={start.setBudget}
            onSubmitEditing={() => {
              if (start.canStart) void start.go()
            }}
          />
          {start.budgetHint ? (
            <GoalLoopText size={12} style={{ color: status.stuck.softFg }}>
              {start.budgetHint}
            </GoalLoopText>
          ) : null}
        </View>
      </Labelled>
      <View style={{ flexDirection: 'row' }}>
        <Button size="sm" disabled={!start.canStart} onPress={() => void start.go()}>
          {start.busy ? WORDS.starting : WORDS.button}
        </Button>
      </View>
    </View>
  )
}

/**
 * Native peer of web's `GoalLoopStartCard`: what a loop is, and its start — one of
 * the approved goals, its agents in their order, and the budget, without which it does not start.
 * Opened by “New loop”, it leads back to the loop before it.
 */
export default function GoalLoopStartCard({ start, renderModelChip }: GoalLoopStartCardProps) {
  return (
    <View style={{ alignItems: 'center', gap: nativeSpace[5] }}>
      {start.back ? (
        <GoalLoopLink label={WORDS.back} onPress={start.back} disabled={start.busy} />
      ) : null}
      <GoalLoopTile size="lg" />
      <GoalLoopText accessibilityRole="header" size={20} weight="600">
        {start.back ? GOAL_LOOP_COPY.banner.newLoop : WORDS.none}
      </GoalLoopText>
      <GoalLoopText tone="secondary" style={{ maxWidth: 320, textAlign: 'center' }}>
        {WORDS.about}
      </GoalLoopText>
      <View style={{ width: '100%', marginTop: nativeSpace[6] }}>
        <GoalLoopCard title={WORDS.title}>
          {start.goals.length > 0 ? (
            <StartForm start={start} {...(renderModelChip ? { renderModelChip } : {})} />
          ) : (
            <GoalLoopText
              tone="secondary"
              style={{
                paddingHorizontal: nativeSpace[8],
                paddingTop: nativeSpace[2],
                paddingBottom: nativeSpace[8],
              }}
            >
              {WORDS.noGoal}
            </GoalLoopText>
          )}
        </GoalLoopCard>
      </View>
    </View>
  )
}
