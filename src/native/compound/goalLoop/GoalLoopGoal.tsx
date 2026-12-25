import { View } from 'react-native'
import { GOAL_LOOP_COPY, type GoalLoopGoalView } from '../../../headless'
import { nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import GoalLoopCard from './GoalLoopCard'
import GoalLoopText from './GoalLoopText'

export interface GoalLoopGoalProps {
  goal: GoalLoopGoalView
}

/** Native peer of web's `GoalLoopGoal`: what the loop works towards and what holds it, fixed since its start. */
export default function GoalLoopGoal({ goal }: GoalLoopGoalProps) {
  const { theme } = useNativeTheme()
  const parted = { borderTopWidth: 1, borderTopColor: theme.border.subtle }
  return (
    <GoalLoopCard title={GOAL_LOOP_COPY.goal.title}>
      <GoalLoopText
        tone="secondary"
        style={{ paddingHorizontal: nativeSpace[8], paddingBottom: nativeSpace[5] }}
      >
        {goal.about}
      </GoalLoopText>
      <View
        style={{
          ...parted,
          gap: nativeSpace[3],
          paddingHorizontal: nativeSpace[8],
          paddingVertical: nativeSpace[5],
        }}
      >
        {goal.rows.map((row) => (
          <View key={row.label} style={{ flexDirection: 'row', gap: nativeSpace[6] }}>
            <GoalLoopText tone="muted" style={{ width: 64 }}>
              {row.label}
            </GoalLoopText>
            <View style={{ flex: 1, gap: 5 }}>
              {row.values.map((value) => (
                <GoalLoopText key={value}>{value}</GoalLoopText>
              ))}
            </View>
          </View>
        ))}
      </View>
      <View
        style={{
          ...parted,
          paddingHorizontal: nativeSpace[8],
          paddingTop: nativeSpace[5],
          paddingBottom: nativeSpace[7],
        }}
      >
        <GoalLoopText size={12} tone="muted">
          {goal.fixed}
        </GoalLoopText>
      </View>
    </GoalLoopCard>
  )
}
