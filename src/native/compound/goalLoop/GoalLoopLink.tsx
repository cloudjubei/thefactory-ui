import { Pressable } from 'react-native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import GoalLoopText from './GoalLoopText'

export interface GoalLoopLinkProps {
  label: string
  onPress: () => void
}

/** A way on that is only words. */
export default function GoalLoopLink({ label, onPress }: GoalLoopLinkProps) {
  const { theme } = useNativeTheme()
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      hitSlop={10}
      style={({ pressed }) => ({ alignSelf: 'flex-start', opacity: pressed ? 0.6 : 1 })}
    >
      <GoalLoopText weight="500" style={{ color: theme.accent.primary }}>
        {label}
      </GoalLoopText>
    </Pressable>
  )
}
