import { Text, View } from 'react-native'

import type { ProcessRunManagerView } from '../../../headless'
import { nativeRadii } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'

export type RunManagerChipProps = {
  view: ProcessRunManagerView
}

/** Native peer of web's `RunManagerChip`: the run's manager in its head, read-only. */
export function RunManagerChip({ view }: RunManagerChipProps) {
  const { theme, status } = useNativeTheme()
  return (
    <View
      accessibilityLabel={view.label}
      accessibilityHint={view.detail}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        height: 28,
        paddingHorizontal: 8,
        borderWidth: 1,
        borderColor: theme.border.subtle,
        borderRadius: nativeRadii[2],
      }}
    >
      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: status.done.bg }} />
      <Text style={{ fontSize: 11, color: theme.text.secondary }}>{view.label}</Text>
    </View>
  )
}
