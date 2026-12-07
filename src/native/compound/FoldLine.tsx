import { useState, type ReactNode } from 'react'
import { Pressable, Text, View } from 'react-native'
import { nativeRadii, nativeSpace } from '../../tokens/native'
import { useNativeTheme } from '../hooks/useNativeTheme'
import { IconChevron } from '../icons'

export type FoldLineProps = {
  /** What the line says, closed or open. */
  label: string
  /** Open from the start. */
  defaultOpen?: boolean
  /** What the line holds, shown once it is opened. */
  children: ReactNode
}

/**
 * One line that folds what it holds: closed until it is pressed, then what it
 * stands for. Native peer of web's `FoldLine`.
 */
export default function FoldLine({ label, defaultOpen = false, children }: FoldLineProps) {
  const { theme } = useNativeTheme()
  const [open, setOpen] = useState(defaultOpen)
  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={label}
        onPress={() => setOpen((value) => !value)}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: nativeSpace[2],
          paddingHorizontal: nativeSpace[4],
          paddingVertical: nativeSpace[2],
          borderRadius: nativeRadii[2],
          borderWidth: 1,
          borderColor: theme.border.subtle,
          backgroundColor: theme.surface.overlay,
        }}
      >
        <View style={{ transform: [{ rotate: open ? '90deg' : '0deg' }] }}>
          <IconChevron size={14} color={theme.text.secondary} />
        </View>
        <Text style={{ fontSize: 13, fontWeight: '600', color: theme.text.secondary }}>
          {label}
        </Text>
      </Pressable>
      {open ? (
        <View style={{ marginTop: nativeSpace[2], gap: nativeSpace[2] }}>{children}</View>
      ) : null}
    </View>
  )
}
