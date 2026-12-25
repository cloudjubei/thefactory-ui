import type { ReactNode } from 'react'
import { Pressable } from 'react-native'
import { nativeRadii } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'

export interface GoalLoopIconButtonProps {
  label: string
  onPress: () => void
  children: ReactNode
}

/** A framed square action of the loop's header, as the run head draws its own. */
export default function GoalLoopIconButton({ label, onPress, children }: GoalLoopIconButtonProps) {
  const { theme } = useNativeTheme()
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => ({
        width: 32,
        height: 32,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: nativeRadii[2],
        borderWidth: 1,
        borderColor: theme.border.default,
        backgroundColor: pressed ? theme.surface.muted : theme.surface.raised,
      })}
    >
      {children}
    </Pressable>
  )
}
