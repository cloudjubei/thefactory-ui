import { Pressable, Text, View } from 'react-native'
import { red } from '../../../tokens/colors'
import { useNativeTheme } from '../../hooks/useNativeTheme'

export interface RecordButtonProps {
  label: string
  /** What it records, for a screen reader: `Record this page`. */
  title: string
  disabled?: boolean
  onPress: () => void
  /** A phone's header: as tall as Close beside it. */
  compact?: boolean
}

/** The red-outlined Record with its dot, as Report an issue draws it. Native peer of web's `RecordButton`. */
export default function RecordButton({
  label,
  title,
  disabled = false,
  onPress,
  compact = false,
}: RecordButtonProps) {
  const { theme } = useNativeTheme()
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={{
        height: compact ? 40 : 30,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 10,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: red[600],
        backgroundColor: theme.surface.raised,
        opacity: disabled ? 0.5 : 1,
      }}
    >
      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: red[600] }} />
      <Text style={{ fontSize: 13, fontWeight: '600', color: red[700] }}>{label}</Text>
    </Pressable>
  )
}
