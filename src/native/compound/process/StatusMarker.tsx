import { useEffect, useRef, type ReactNode } from 'react'
import { AccessibilityInfo, Animated, Easing, View } from 'react-native'

import type { ProcessStatusTone } from '../../../headless'
import { useNativeTheme } from '../../hooks/useNativeTheme'

export interface StatusMarkerProps {
  shape: 'solid' | 'ring' | 'dashed'
  tone: ProcessStatusTone
  /** The ring turns: only for work that is going on. */
  spin?: boolean
  /** `md` — a list row's 22pt mark; `sm` — an 18pt one beside a line of text. */
  size?: 'sm' | 'md'
  /** What the mark says, for a screen reader. */
  label?: string
  /** Its glyph, in the colour that reads on the mark; a dashed one has none. */
  renderGlyph?: ((color: string) => ReactNode) | undefined
}

/**
 * Native peer of web's `StatusMarker`: filled for a verdict, a dashed outline
 * for what has not run or decided nothing, and — only for running work — a ring
 * that spins (held still when the device asks for reduced motion).
 */
export default function StatusMarker({
  shape,
  tone,
  spin = false,
  size = 'md',
  label,
  renderGlyph,
}: StatusMarkerProps) {
  const { status, theme } = useNativeTheme()
  const variant = status[tone]
  const box = size === 'md' ? 22 : 18
  const rotation = useRef(new Animated.Value(0)).current
  useEffect(() => {
    if (!spin) return
    let loop: Animated.CompositeAnimation | undefined
    let cancelled = false
    void AccessibilityInfo.isReduceMotionEnabled().then((reduced) => {
      if (cancelled || reduced) return
      loop = Animated.loop(
        Animated.timing(rotation, {
          toValue: 1,
          duration: 900,
          easing: Easing.linear,
          useNativeDriver: false,
        }),
      )
      loop.start()
    })
    return () => {
      cancelled = true
      loop?.stop()
      rotation.setValue(0)
    }
  }, [spin, rotation])
  const turn = rotation.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] })
  return (
    <View
      {...(label ? { accessibilityLabel: label } : {})}
      style={{
        width: box,
        height: box,
        borderRadius: 999,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: shape === 'solid' ? variant.bg : theme.surface.base,
        borderWidth: 1.5,
        borderColor:
          shape === 'dashed'
            ? theme.border.strong
            : shape === 'ring'
              ? variant.softBorder
              : variant.bg,
        borderStyle: shape === 'dashed' ? 'dashed' : 'solid',
      }}
    >
      {spin ? (
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: -1.5,
            left: -1.5,
            right: -1.5,
            bottom: -1.5,
            borderRadius: 999,
            borderWidth: 1.5,
            borderColor: variant.bg,
            borderTopColor: 'transparent',
            transform: [{ rotate: turn }],
          }}
        />
      ) : null}
      {shape === 'dashed' ? null : renderGlyph?.(shape === 'ring' ? variant.bg : variant.fg)}
    </View>
  )
}
