import { View } from 'react-native'
import {
  signOffRecordingSettingRow,
  useCapabilitySettings,
  useSignOffOutputs,
  type SignOffOutputOwner,
} from '../../../headless'
import { nativeSpace } from '../../../tokens/native'
import SignOffOutputSettingsPanel from './SignOffOutputSettingsPanel'
import SignOffRecordingSetting from './SignOffRecordingSetting'

export interface SignOffOutputSettingsProps {
  /** The project or the group whose sign-off this is. */
  owner: SignOffOutputOwner
}

/**
 * Native peer of web's `SignOffOutputSettings`: the sign-off block, last in
 * Settings — the recording-at-sign-off switch, then the outputs — read and
 * changed through the backend.
 */
export default function SignOffOutputSettings({ owner }: SignOffOutputSettingsProps) {
  const outputs = useSignOffOutputs(owner)
  const capabilities = useCapabilitySettings(owner)
  const recording = signOffRecordingSettingRow(capabilities.view)
  return (
    <View style={{ gap: nativeSpace[4] }}>
      {recording ? (
        <SignOffRecordingSetting
          row={recording}
          busy={capabilities.busy}
          error={capabilities.error}
          onToggle={capabilities.toggle}
          onInherit={capabilities.inherit}
        />
      ) : null}
      <SignOffOutputSettingsPanel
        views={outputs.views}
        own={outputs.own}
        choices={outputs.choices}
        noNotes={outputs.noNotes}
        intro={outputs.intro}
        canAdd={outputs.canAdd}
        error={outputs.error}
        busy={outputs.busy}
        onSave={outputs.save}
        onRemove={outputs.remove}
      />
    </View>
  )
}
