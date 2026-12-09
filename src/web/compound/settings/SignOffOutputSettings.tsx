import {
  signOffRecordingSettingRow,
  useCapabilitySettings,
  useSignOffOutputs,
  type SignOffOutputOwner,
} from '../../../headless'
import SignOffOutputSettingsPanel from './SignOffOutputSettingsPanel'
import SignOffRecordingSetting from './SignOffRecordingSetting'

export interface SignOffOutputSettingsProps {
  /** The project or the group whose sign-off this is. */
  owner: SignOffOutputOwner
}

/**
 * A project's or a group's sign-off block in its Settings, read and changed
 * through the backend: the recording-at-sign-off switch, then the sign-off
 * outputs it affects (`SignOffOutputSettingsPanel`). Settings shows it last.
 * Native peer: `native/compound/settings/SignOffOutputSettings`.
 */
export default function SignOffOutputSettings({ owner }: SignOffOutputSettingsProps) {
  const outputs = useSignOffOutputs(owner)
  const capabilities = useCapabilitySettings(owner)
  const recording = signOffRecordingSettingRow(capabilities.view)
  return (
    <div className="flex flex-col gap-4">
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
    </div>
  )
}
