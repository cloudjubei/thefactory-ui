import { View, type StyleProp, type ViewStyle } from 'react-native'
import { nativeRadii } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'

export interface GoalLoopMeterProps {
  label: string
  /** How full it is, 0 to 1. */
  share: number
  /** `accent` — how far something came; `working` — used up; `running` — time that runs. */
  tone?: 'accent' | 'working' | 'running'
  style?: StyleProp<ViewStyle>
}

/** Native peer of web's `GoalLoopMeter`: the Loop tab's one bar. */
export default function GoalLoopMeter({
  label,
  share,
  tone = 'accent',
  style,
}: GoalLoopMeterProps) {
  const { theme, status } = useNativeTheme()
  const percent = Math.round(share * 100)
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      style={[
        {
          height: 6,
          overflow: 'hidden',
          borderRadius: nativeRadii.round,
          backgroundColor: theme.surface.muted,
        },
        style,
      ]}
    >
      <View
        style={{
          width: `${percent}%`,
          height: '100%',
          borderRadius: nativeRadii.round,
          backgroundColor: tone === 'accent' ? theme.accent.primary : status[tone].bg,
        }}
      />
    </View>
  )
}
