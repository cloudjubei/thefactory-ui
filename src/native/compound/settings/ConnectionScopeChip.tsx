import { Pressable, Text, View } from 'react-native'
import { CONNECTION_SCOPE_COPY } from '../../../headless'
import { nativeRadii } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'

export type ConnectionScopeChipProps = {
  /** Who uses the connection, as a short line. */
  label: string
  /** Opens the Used by editor; without it the chip only says who uses the connection. */
  onPress?: () => void
}

/** Native peer of web's `ConnectionScopeChip`: a connection's Used by on its row. */
export default function ConnectionScopeChip({ label, onPress }: ConnectionScopeChipProps) {
  const { theme } = useNativeTheme()
  const content = (
    <>
      <Text style={{ fontSize: 11, color: theme.text.muted }}>{CONNECTION_SCOPE_COPY.usedBy}</Text>
      <Text style={{ flexShrink: 1, fontSize: 11, color: theme.text.primary }} numberOfLines={1}>
        {label}
      </Text>
    </>
  )
  const style = {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    alignSelf: 'flex-start' as const,
    maxWidth: '100%' as const,
    gap: 4,
    borderRadius: nativeRadii.round,
    borderWidth: 1,
    borderColor: theme.border.subtle,
    paddingHorizontal: 8,
    paddingVertical: 2,
  }
  if (!onPress) return <View style={style}>{content}</View>
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${CONNECTION_SCOPE_COPY.usedBy}: ${label}`}
      hitSlop={6}
      onPress={onPress}
      style={({ pressed }) => ({
        ...style,
        backgroundColor: pressed ? theme.surface.hover : 'transparent',
      })}
    >
      {content}
    </Pressable>
  )
}
