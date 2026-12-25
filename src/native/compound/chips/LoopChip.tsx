import { Pressable, Text, View } from 'react-native'

import { GOAL_LOOP_COPY } from '../../../headless'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { IconLoop } from '../../icons'
import { chipPillStyle, chipPillTextStyle } from './pillStyles'

export interface LoopChipProps {
  /** Opens the loop the run is a round of; the chip is a mark only without it. */
  onOpen?: () => void
}

/** Native peer of web's `LoopChip`: marks a run as one round of its project's goal loop. */
export default function LoopChip({ onOpen }: LoopChipProps) {
  const { theme } = useNativeTheme()
  const face = (
    <View style={[chipPillStyle(theme), { gap: 4, borderColor: theme.accent.softBorder }]}>
      <IconLoop size={11} />
      <Text style={[chipPillTextStyle(theme), { color: theme.accent.softFg }]}>
        {GOAL_LOOP_COPY.chip}
      </Text>
    </View>
  )
  return onOpen ? (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={GOAL_LOOP_COPY.back}
      onPress={onOpen}
      hitSlop={8}
      style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
    >
      {face}
    </Pressable>
  ) : (
    face
  )
}
