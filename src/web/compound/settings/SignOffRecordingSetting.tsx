import type { CapabilitySettingsRow } from '../../../headless'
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

/**
 * The recording-at-sign-off switch, at the head of the sign-off block in
 * Settings, above the sign-off outputs it affects. Native peer:
 * `native/compound/settings/SignOffRecordingSetting`.
 */
export default function SignOffRecordingSetting({
  row,
  busy,
  error,
  onToggle,
  onInherit,
}: SignOffRecordingSettingProps) {
  return (
    <div className="flex max-w-2xl flex-col gap-2" data-testid="sign-off-recording-setting">
      <div className="rounded-lg border border-(--border-subtle) p-3">
        <CapabilitySettingRow row={row} busy={busy} onToggle={onToggle} onInherit={onInherit} />
      </div>
      {error ? <Alert>{error}</Alert> : null}
    </div>
  )
}
