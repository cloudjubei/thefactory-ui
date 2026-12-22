import { useSignOffEvidenceSettings, type SignOffEvidenceOwner } from '../../../headless'
import SignOffEvidenceSettingsPanel from './SignOffEvidenceSettingsPanel'

export interface SignOffEvidenceSettingsProps {
  /** The project or the group whose setting this is. */
  owner: SignOffEvidenceOwner
}

/** Native peer of web's `SignOffEvidenceSettings`: the setting read and saved through the backend. */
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
