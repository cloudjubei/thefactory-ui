import { View } from 'react-native'
import type { CapabilitySettingsRow } from '../../../headless'
import { nativeRadii, nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import Alert from '../../primitives/Alert'
import { CapabilitySettingRow } from './CapabilitySettingsPanel'

export interface SignOffRecordingSettingProps {
  /** The recording switch, as `signOffRecordingSettingRow` reads it from the capabilities view. */
  row: CapabilitySettingsRow
  busy: boolean
  /** Why the last change was refused. */
  error: string | null
  onToggle: (row: CapabilitySettingsRow, on: boolean) => void
  onInherit: (row: CapabilitySettingsRow) => void
}

/** Native peer of web's `SignOffRecordingSetting`: the recording switch above the sign-off outputs. */
export default function SignOffRecordingSetting({
  row,
  busy,
  error,
  onToggle,
  onInherit,
}: SignOffRecordingSettingProps) {
  const { theme } = useNativeTheme()
  return (
    <View testID="sign-off-recording-setting" style={{ gap: nativeSpace[2] }}>
      <View
        style={{
          borderWidth: 1,
          borderColor: theme.border.subtle,
          borderRadius: nativeRadii[2],
          padding: nativeSpace[3],
        }}
      >
        <CapabilitySettingRow row={row} busy={busy} onToggle={onToggle} onInherit={onInherit} />
      </View>
      {error ? <Alert>{error}</Alert> : null}
    </View>
  )
}
