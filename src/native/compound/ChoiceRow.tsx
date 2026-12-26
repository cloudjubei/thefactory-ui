import type { ReactNode } from 'react'
import { Pressable, Text, View } from 'react-native'

import { nativeRadii } from '../../tokens/native'
import { useNativeTheme } from '../hooks/useNativeTheme'
import Spinner from '../primitives/Spinner'

export type ChoiceRowProps = {
  label: string
  detail?: string
  /** Drawn beside the label, such as the agent's own pick. */
  badge?: ReactNode
  /** What a press does, at the row's end. */
  action: string
  disabled?: boolean
  /** This row's answer is on its way. */
  busy?: boolean
  minHeight?: number
  onPress: () => void
}

/** Native peer of [web's `ChoiceRow`](../../web/compound/ChoiceRow.tsx): one answer, sent in one tap. */
export default function ChoiceRow({
  label,
  detail,
  badge,
  action,
  disabled,
  busy,
  minHeight,
  onPress,
}: ChoiceRowProps) {
  const { theme } = useNativeTheme()
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled, busy: !!busy }}
      disabled={disabled}
      onPress={onPress}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        minHeight,
        paddingHorizontal: 12,
        paddingVertical: 10,
        borderWidth: 1,
        borderColor: theme.border.default,
        borderRadius: nativeRadii[2],
        backgroundColor: theme.surface.raised,
        opacity: disabled ? 0.6 : 1,
      }}
    >
      <View
        style={{
          width: 18,
          height: 18,
          borderRadius: 9,
          borderWidth: 1.5,
          borderColor: theme.border.strong,
        }}
      />
      <View style={{ flex: 1, gap: 2 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <Text style={{ fontSize: 13, fontWeight: '600', color: theme.text.primary }}>
            {label}
          </Text>
          {badge}
        </View>
        {detail ? (
          <Text style={{ fontSize: 12, color: theme.text.secondary }}>{detail}</Text>
        ) : null}
      </View>
      {busy ? (
        <Spinner size={16} color={theme.accent.primary} />
      ) : (
        <Text style={{ fontSize: 12, fontWeight: '600', color: theme.accent.primary }}>
          {action}
        </Text>
      )}
    </Pressable>
  )
}
