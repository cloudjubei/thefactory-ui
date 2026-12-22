import type { SignOffEvidenceMode, SignOffEvidenceSettings } from 'thefactory-tools/types'
import type { SignOffOutputOwner } from './signOffOutputSettingsTypes'

/** The project or the group whose sign-off evidence setting this is. */
export type SignOffEvidenceOwner = SignOffOutputOwner

/** The main group a project's setting falls back to. */
export interface SignOffEvidenceMainGroup {
  title: string
  type: 'MAIN' | 'SCOPE'
  signOffEvidence?: SignOffEvidenceSettings
}

/** What `signOffEvidenceSettingsView` is read from. */
export interface SignOffEvidenceSettingsInput {
  owner: SignOffEvidenceOwner
  saved: SignOffEvidenceSettings | undefined
  /** The project's main group, when the owner is a project. */
  mainGroup?: SignOffEvidenceMainGroup
  /** The folder as typed, before it is saved. */
  folderDraft?: string
}

/** One answer of the Off / Required switch. */
export interface SignOffEvidenceModeOption {
  value: SignOffEvidenceMode
  label: string
}

/** The sign-off evidence setting as Settings shows it. */
export interface SignOffEvidenceSettingsView {
  intro: string
  /** Where the setting comes from when the project states none of it: its group. */
  source?: string
  mode: SignOffEvidenceMode
  modeOptions: SignOffEvidenceModeOption[]
  /** What the folder field shows: the draft, else the setting in use. */
  folder: string
  /** Why the folder as typed cannot be kept. */
  folderProblem?: string
  /** The folder field differs from what is saved. */
  folderDirty: boolean
  planMustList: boolean
  missingBlocksApprove: boolean
  /** What Off means, shown while it is Off. */
  offLine: string
}
