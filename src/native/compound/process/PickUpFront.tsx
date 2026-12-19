import type { ReactNode } from 'react'
import { Text, View } from 'react-native'

import { PARK_ANSWERS_COPY } from '../../../headless'
import { nativeRadii, nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'

/**
 * Native peers of [web's pick-up-front blocks](../../../web/compound/process/PickUpFront.tsx).
 * The caption over a set of answers laid out pick-up-front.
 */
export function PickUpFrontHeading({ children }: { children: ReactNode }) {
  const { theme } = useNativeTheme()
  return (
    <Text
      style={{
        fontSize: 11,
        fontWeight: '600',
        letterSpacing: 0.6,
        textTransform: 'uppercase',
        color: theme.text.muted,
      }}
    >
      {children}
    </Text>
  )
}

/** The answer in front, shown whole: its name and tag, then what it does and its buttons. */
export function PickUpFrontLead({
  label,
  tag,
  children,
}: {
  label: ReactNode
  tag?: ReactNode
  children: ReactNode
}) {
  const { theme } = useNativeTheme()
  return (
    <View
      style={{
        gap: nativeSpace[2],
        borderRadius: nativeRadii[3],
        borderWidth: 1,
        borderColor: theme.accent.softBorder,
        backgroundColor: theme.surface.raised,
        paddingHorizontal: 14,
        paddingVertical: nativeSpace[3],
      }}
    >
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
        <Text style={{ fontSize: 14.5, fontWeight: '600', color: theme.text.primary }}>
          {label}
        </Text>
        {tag}
      </View>
      {children}
    </View>
  )
}

/** The other answers, one tap away under "Or:". */
export function PickUpFrontOthers({ children }: { children: ReactNode }) {
  const { theme } = useNativeTheme()
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
      <Text style={{ fontSize: 12.5, color: theme.text.muted }}>{PARK_ANSWERS_COPY.or}</Text>
      {children}
    </View>
  )
}

/**
 * The tag on the answer recommended: blue for the manager's pick, a dashed
 * grey outline for Overseer's own suggestion (`suggested`).
 */
export function PickTag({
  children,
  suggested = false,
}: {
  children: ReactNode
  suggested?: boolean
}) {
  const { theme } = useNativeTheme()
  return (
    <View
      style={{
        borderRadius: 999,
        borderWidth: 1,
        borderStyle: suggested ? 'dashed' : 'solid',
        borderColor: suggested ? theme.border.default : theme.accent.softBorder,
        backgroundColor: suggested ? 'transparent' : theme.accent.softBg,
        paddingHorizontal: 8,
        paddingVertical: 1,
      }}
    >
      <Text
        style={{
          fontSize: 10.5,
          fontWeight: '600',
          color: suggested ? theme.text.muted : theme.accent.softFg,
        }}
      >
        {children}
      </Text>
    </View>
  )
}

/** The manager's pick in its own words, when no answer carries it: one line above the answers. */
export function PickLine({ label, text }: { label: string; text: string }) {
  const { theme } = useNativeTheme()
  return (
    <View
      style={{
        borderLeftWidth: 3,
        borderLeftColor: theme.accent.softBorder,
        backgroundColor: theme.accent.softBg,
        borderTopRightRadius: 6,
        borderBottomRightRadius: 6,
        paddingHorizontal: 9,
        paddingVertical: 4,
      }}
    >
      <Text style={{ fontSize: 12.5, color: theme.text.secondary }}>
        {`${label} `}
        <Text style={{ fontWeight: '600', color: theme.text.primary }}>{text}</Text>
      </Text>
    </View>
  )
}
