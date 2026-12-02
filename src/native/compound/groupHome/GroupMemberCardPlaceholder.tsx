import type { ReactNode } from 'react'
import { Pressable, Text, View } from 'react-native'
import { nativeRadii, nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import Skeleton from '../../primitives/Skeleton'

export interface GroupMemberCardPlaceholderProps {
  title: string
  icon: ReactNode
  onSelect: () => void
}

/**
 * A member's card while the group's status is still being read. Native peer of
 * web's `GroupMemberCardPlaceholder`: name and icon at once, opening the
 * project, the status lines pulsing where they will appear.
 */
export default function GroupMemberCardPlaceholder({
  title,
  icon,
  onSelect,
}: GroupMemberCardPlaceholderProps) {
  const { theme } = useNativeTheme()
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ busy: true }}
      onPress={onSelect}
      style={({ pressed }) => ({
        gap: nativeSpace[3],
        padding: nativeSpace[6],
        borderRadius: nativeRadii[3],
        borderWidth: 1,
        borderColor: theme.border.subtle,
        backgroundColor: pressed ? theme.surface.muted : theme.surface.raised,
      })}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: nativeSpace[4] }}>
        <View style={{ width: 24, alignItems: 'center' }}>{icon}</View>
        <Text
          numberOfLines={1}
          style={{ flex: 1, fontSize: 14, fontWeight: '500', color: theme.text.primary }}
        >
          {title}
        </Text>
      </View>
      <Skeleton style={{ height: 4, width: '100%' }} />
      <Skeleton style={{ height: 12, width: '40%' }} />
      <Skeleton style={{ height: 16, width: '33%' }} />
    </Pressable>
  )
}
