import type { ReactNode } from 'react'
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native'
import { nativeRadii, nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'

export interface GoalLoopTintedProps {
  tint: string
  /** How much of the tint shows, 0 to 1. */
  share: number
  border: string
  style?: StyleProp<ViewStyle>
  children: ReactNode
}

/** A card in a tone of its own, over the raised surface: React Native has no `color-mix()`. */
export default function GoalLoopTinted({
  tint,
  share,
  border,
  style,
  children,
}: GoalLoopTintedProps) {
  const { theme } = useNativeTheme()
  return (
    <View
      style={[
        {
          overflow: 'hidden',
          borderRadius: nativeRadii[5],
          borderWidth: 1,
          borderColor: border,
          backgroundColor: theme.surface.raised,
          paddingHorizontal: nativeSpace[8],
          paddingVertical: nativeSpace[6],
        },
        style,
      ]}
    >
      <View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { backgroundColor: tint, opacity: share }]}
      />
      {children}
    </View>
  )
}
