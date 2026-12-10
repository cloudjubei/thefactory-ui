import { Pressable, Text, View } from 'react-native'

import { runSupervisorView } from '../../../headless/utils/runSupervisor'
import { nativeRadii } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'

export type RunSupervisorSwitchProps = {
  on: boolean
  /** Switch it; absent where it only shows — a run that has ended. */
  onSwitch?: (enabled: boolean) => void
  disabled?: boolean
}

/** Native peer of web's `RunSupervisorSwitch`. */
export function RunSupervisorSwitch({ on, onSwitch, disabled = false }: RunSupervisorSwitchProps) {
  const { theme, status } = useNativeTheme()
  const view = runSupervisorView(on)
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: view.on, disabled: !onSwitch || disabled }}
      accessibilityLabel={view.label}
      accessibilityHint={view.hint}
      disabled={!onSwitch || disabled}
      onPress={() => onSwitch?.(!view.on)}
      testID="run-supervisor-switch"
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
      <View
        style={{
          width: 8,
          height: 8,
          borderRadius: 4,
          backgroundColor: view.on ? status.done.bg : status.empty.softBorder,
        }}
      />
      <Text style={{ fontSize: 11, color: theme.text.secondary }}>{view.label}</Text>
    </Pressable>
  )
}
