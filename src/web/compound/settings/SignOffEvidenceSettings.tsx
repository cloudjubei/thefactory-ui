import { useSignOffEvidenceSettings, type SignOffEvidenceOwner } from '../../../headless'
import SignOffEvidenceSettingsPanel from './SignOffEvidenceSettingsPanel'

export interface SignOffEvidenceSettingsProps {
  /** The project or the group whose setting this is. */
  owner: SignOffEvidenceOwner
}

/**
 * A project's or a group's "Sign-off evidence" in its Settings, read and saved
 * through the backend: what `SignOffEvidenceSettingsPanel` shows. Native peer:
 * `native/compound/settings/SignOffEvidenceSettings`.
 */
export default function SignOffEvidenceSettings({ owner }: SignOffEvidenceSettingsProps) {
  const evidence = useSignOffEvidenceSettings(owner)
  return (
    <SignOffEvidenceSettingsPanel
      view={evidence.view}
      error={evidence.error}
      onChange={evidence.change}
      onTypeFolder={evidence.typeFolder}
      onSaveFolder={evidence.saveFolder}
    />
  )
}
