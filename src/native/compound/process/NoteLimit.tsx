import { Text, type StyleProp, type TextStyle } from 'react-native'

import type { ParkNoteLimit } from '../../../headless'
import { useNativeTheme } from '../../hooks/useNativeTheme'

/**
 * Native peer of [web's `NoteLimit`](../../../web/compound/process/NoteLimit.tsx).
 * How a note stands against the shared note cap, beside its Send: quiet until
 * it nears the cap, then a count, red with why once past it — Send is held
 * back then, and the note is never cut short.
 */
export default function NoteLimit({
  limit,
  style,
}: {
  limit: ParkNoteLimit
  style?: StyleProp<TextStyle>
}) {
  const { theme, status } = useNativeTheme()
  if (!limit.counter) return null
  return (
    <Text
      accessibilityLiveRegion="polite"
      style={[
        {
          fontSize: 11,
          fontVariant: ['tabular-nums'],
          ...(limit.over
            ? { fontWeight: '600', color: status.stuck.softFg }
            : { color: theme.text.muted }),
        },
        style,
      ]}
    >
      {limit.over && limit.tooLong ? `${limit.counter} · ${limit.tooLong}` : limit.counter}
    </Text>
  )
}
