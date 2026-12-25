import { View } from 'react-native'
import { GOAL_LOOP_COPY, type GoalLoopDashboard } from '../../../headless'
import { nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import Alert from '../../primitives/Alert'
import { Button } from '../../primitives/Button'
import GoalLoopText from './GoalLoopText'
import GoalLoopTinted from './GoalLoopTinted'

export interface GoalLoopNeedsYouProps {
  needs: NonNullable<GoalLoopDashboard['needs']>
  onReview: () => void
}

/** Native peer of web's `GoalLoopNeedsYou`: the sign-off that waits, with why its last approval brought nothing in. */
export default function GoalLoopNeedsYou({ needs, onReview }: GoalLoopNeedsYouProps) {
  const { status } = useNativeTheme()
  const { title, review } = GOAL_LOOP_COPY.needs
  const tone = status.on_hold
  return (
    <GoalLoopTinted
      tint={tone.softBg}
      share={0.55}
      border={tone.softBorder}
      style={{ gap: nativeSpace[4] }}
    >
      <GoalLoopText
        accessibilityRole="header"
        size={11}
        weight="600"
        style={{ letterSpacing: 0.55, textTransform: 'uppercase', color: tone.softFg }}
      >
        {title}
      </GoalLoopText>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: nativeSpace[5] }}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <GoalLoopText size={14} weight="700">
            {needs.title}
          </GoalLoopText>
          <GoalLoopText tone="secondary">{needs.line}</GoalLoopText>
        </View>
        <Button size="sm" onPress={onReview}>
          {review}
        </Button>
      </View>
      {needs.notice ? <Alert>{needs.notice}</Alert> : null}
    </GoalLoopTinted>
  )
}
