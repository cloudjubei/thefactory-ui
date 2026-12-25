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
import GoalLoopCard from './GoalLoopCard'
import GoalLoopLink from './GoalLoopLink'
import GoalLoopText from './GoalLoopText'
import GoalLoopTile from './GoalLoopTile'

export interface GoalLoopStartCardProps {
  start: UseGoalLoop['start']
  /** The app's launch chooser: the agent every round works on. */
  renderModelChip?: (slot: LaunchModelChipSlot) => ReactNode
}

const WORDS = GOAL_LOOP_COPY.start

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
  const { theme } = useNativeTheme()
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
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          columnGap: nativeSpace[16],
          rowGap: nativeSpace[8],
        }}
      >
        {renderModelChip ? (
          <Labelled label={WORDS.agent}>{renderModelChip(start.modelChip)}</Labelled>
        ) : null}
        <Labelled label={WORDS.budget}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: nativeSpace[3] }}>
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
          </View>
        </Labelled>
      </View>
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
 * the approved goals, the agent, and the budget, without which it does not start.
 * Opened by “New loop”, it leads back to the loop that reached its target.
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
