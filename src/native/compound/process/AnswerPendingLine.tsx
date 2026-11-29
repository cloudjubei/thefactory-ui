import { Text, View } from 'react-native'

import { nativeRadii, nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import Spinner from '../../primitives/Spinner'

/**
 * A review's answer on its way, in place of its answers until the host
 * replies: what the answer is doing now, with a spinner. Read out as it
 * appears. The native peer of the web `AnswerPendingLine`.
 */
export default function AnswerPendingLine({ line }: { line: string }) {
  const { theme } = useNativeTheme()
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={line}
      accessibilityLiveRegion="polite"
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: nativeSpace[2],
        borderRadius: nativeRadii[3],
        borderWidth: 1,
        borderColor: theme.border.subtle,
        backgroundColor: theme.surface.muted,
        paddingHorizontal: nativeSpace[3],
        paddingVertical: nativeSpace[2],
      }}
    >
      <Spinner size={14} />
      <Text style={{ fontSize: 13, fontWeight: '500', color: theme.text.primary }}>{line}</Text>
    </View>
  )
}
