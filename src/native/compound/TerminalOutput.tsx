import { useMemo, useRef, useState } from 'react'
import {
  Pressable,
  ScrollView,
  Text,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type TextStyle,
} from 'react-native'

import {
  TERMINAL_BACKGROUND,
  TERMINAL_BORDER,
  TERMINAL_DIM_OPACITY,
  TERMINAL_FOLLOW_LABEL,
  TERMINAL_FOREGROUND,
  TERMINAL_MAX_HEIGHT,
  TERMINAL_OUTPUT_LABEL,
  TERMINAL_PALETTE,
  terminalOutputView,
  terminalScrolledToEnd,
  type TerminalSpan,
} from '../../headless'
import { nativeFontFamilies, nativeRadii } from '../../tokens/native'
import { useNativeTheme } from '../hooks/useNativeTheme'
import { IconArrowDownToLine, IconChevronDown, IconChevronRight } from '../icons'

export type TerminalOutputProps = {
  text: string
  /** The heading above the block — "Output" when omitted. */
  label?: string
  /** Folds the block behind its heading, starting closed. */
  collapsed?: boolean
  /** Output still coming in: the block keeps its last line in view, with a button to stop and start that. */
  follow?: boolean
}

function spanStyle(span: TerminalSpan): TextStyle | undefined {
  if (!span.color && !span.bold && !span.dim) return undefined
  return {
    ...(span.color ? { color: TERMINAL_PALETTE[span.color] } : {}),
    ...(span.bold ? { fontWeight: '600' as const } : {}),
    ...(span.dim ? { opacity: TERMINAL_DIM_OPACITY } : {}),
  }
}

/**
 * Native peer of `web/compound/TerminalOutput`: command output dark in both
 * themes, monospace, its colour codes drawn as colour and every other escape
 * sequence dropped, scrolling inside its own container. The text is selectable.
 * Output still coming in follows its last line until the person scrolls up or
 * turns following off, and follows again from the bottom.
 */
export function TerminalOutput({
  text,
  label,
  collapsed = false,
  follow = false,
}: TerminalOutputProps) {
  const { theme } = useNativeTheme()
  const view = useMemo(() => terminalOutputView(text), [text])
  const [open, setOpen] = useState(!collapsed)
  const [following, setFollowing] = useState(true)
  const blockRef = useRef<ScrollView>(null)
  const tracking = follow && following
  const toEnd = () => blockRef.current?.scrollToEnd({ animated: false })
  const onScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { contentOffset, layoutMeasurement, contentSize } = event.nativeEvent
    setFollowing(
      terminalScrolledToEnd({
        offset: contentOffset.y,
        visible: layoutMeasurement.height,
        content: contentSize.height,
      }),
    )
  }
  if (view.lines.length === 0) return null
  const heading = label ?? TERMINAL_OUTPUT_LABEL
  const headingStyle: TextStyle = {
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    color: theme.text.muted,
  }
  return (
    <View style={{ gap: 4 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        {collapsed ? (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: open }}
            onPress={() => setOpen((o) => !o)}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}
          >
            {open ? (
              <IconChevronDown size={12} color={theme.text.muted} />
            ) : (
              <IconChevronRight size={12} color={theme.text.muted} />
            )}
            <Text style={headingStyle}>{heading}</Text>
          </Pressable>
        ) : (
          <Text style={headingStyle}>{heading}</Text>
        )}
        <View style={{ flex: 1 }} />
        {open && follow ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={TERMINAL_FOLLOW_LABEL}
            accessibilityState={{ selected: following }}
            onPress={() => {
              setFollowing(!following)
              if (!following) toEnd()
            }}
            hitSlop={8}
            style={{
              width: 28,
              height: 28,
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: nativeRadii[1],
              borderWidth: 1,
              borderColor: following ? theme.accent.softBorder : theme.border.subtle,
              backgroundColor: following ? theme.accent.softBg : theme.surface.raised,
            }}
          >
            <IconArrowDownToLine
              size={16}
              color={following ? theme.accent.softFg : theme.text.muted}
            />
          </Pressable>
        ) : null}
      </View>
      {open ? (
        <ScrollView
          ref={blockRef}
          nestedScrollEnabled
          onContentSizeChange={tracking ? toEnd : undefined}
          onScroll={follow ? onScroll : undefined}
          scrollEventThrottle={follow ? 100 : undefined}
          style={{
            maxHeight: TERMINAL_MAX_HEIGHT,
            borderRadius: nativeRadii[1],
            borderWidth: 1,
            borderColor: TERMINAL_BORDER,
            backgroundColor: TERMINAL_BACKGROUND,
          }}
          contentContainerStyle={{ padding: 10 }}
        >
          <Text
            selectable
            style={{
              fontFamily: nativeFontFamilies.mono,
              fontSize: 11,
              lineHeight: 17,
              color: TERMINAL_FOREGROUND,
            }}
          >
            {view.lines.map((spans, i) => (
              <Text key={i}>
                {i > 0 ? '\n' : null}
                {spans.map((span, j) => (
                  <Text key={j} style={spanStyle(span)}>
                    {span.text}
                  </Text>
                ))}
              </Text>
            ))}
          </Text>
        </ScrollView>
      ) : null}
    </View>
  )
}

export default TerminalOutput
