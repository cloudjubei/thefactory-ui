import type { ReactNode } from 'react'
import { Pressable, Text, View } from 'react-native'
import type { StyleProp, TextStyle, ViewStyle } from 'react-native'
import { nativeRadii, nativeSpace } from '../../tokens/native'
import { useNativeTheme } from '../hooks/useNativeTheme'
import { IconClose } from '../icons'

export type AlertVariant = 'error' | 'info'

/** The style an alert of `variant` writes its words in, for words an alert is handed as more than text. */
export function useAlertTextStyle(variant: AlertVariant = 'error'): TextStyle {
  const { theme, status } = useNativeTheme()
  return { fontSize: 14, color: variant === 'error' ? status.stuck.softFg : theme.accent.softFg }
}

export interface AlertProps {
  variant?: AlertVariant
  children: ReactNode
  className?: string
  style?: StyleProp<ViewStyle>
  /** Shows a close button that puts the alert away. */
  onDismiss?: () => void
}

export default function Alert({
  variant = 'error',
  children,
  className,
  style,
  onDismiss,
}: AlertProps) {
  const { theme, status } = useNativeTheme()
  const words = useAlertTextStyle(variant)
  const v =
    variant === 'error'
      ? { backgroundColor: status.stuck.softBg, color: status.stuck.softFg }
      : { backgroundColor: theme.accent.softBg, color: theme.accent.softFg }
  const content = typeof children === 'string' ? <Text style={words}>{children}</Text> : children
  return (
    <View
      className={className}
      accessibilityRole={variant === 'error' ? 'alert' : 'text'}
      style={[
        {
          paddingHorizontal: nativeSpace[6],
          paddingVertical: nativeSpace[4],
          borderRadius: nativeRadii[1],
          backgroundColor: v.backgroundColor,
        },
        onDismiss ? { flexDirection: 'row', alignItems: 'flex-start', gap: nativeSpace[4] } : null,
        style,
      ]}
    >
      {onDismiss ? <View style={{ flex: 1, minWidth: 0 }}>{content}</View> : content}
      {onDismiss ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Dismiss"
          hitSlop={8}
          onPress={onDismiss}
        >
          <IconClose size={16} color={v.color} />
        </Pressable>
      ) : null}
    </View>
  )
}
