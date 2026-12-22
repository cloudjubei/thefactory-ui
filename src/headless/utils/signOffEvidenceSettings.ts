import type { SignOffEvidenceSettings } from 'thefactory-tools/types'
import { resolveSignOffEvidenceSettings } from 'thefactory-tools/utils'
import { validateSignOffEvidenceSettings } from 'thefactory-tools/validations'
import { SIGN_OFF_EVIDENCE_SETTINGS_COPY } from './signOffEvidenceSettingsConstants'
import type {
  SignOffEvidenceSettingsInput,
  SignOffEvidenceSettingsView,
} from './signOffEvidenceSettingsTypes'

const FOLDER_ERROR_PREFIX = /^signOffEvidence\.folder /

/** A sign-off evidence setting read from an untyped record's `signOffEvidence`, or `undefined` when it holds none it could keep. Pure. */
export function readSignOffEvidenceSettings(record: unknown): SignOffEvidenceSettings | undefined {
  const value = (record as { signOffEvidence?: unknown } | null | undefined)?.signOffEvidence
  return value !== undefined && validateSignOffEvidenceSettings(value).valid
    ? (value as SignOffEvidenceSettings)
    : undefined
}

/**
 * A project's metadata with this setting. An empty one drops the key: a
 * project update replaces its metadata whole, so an absent key is none. Pure.
 */
export function withSignOffEvidenceSettings(
  metadata: Record<string, unknown> | undefined,
  setting: SignOffEvidenceSettings,
): Record<string, unknown> {
  const { signOffEvidence: _previous, ...rest } = metadata ?? {}
  return Object.keys(setting).length > 0 ? { ...rest, signOffEvidence: setting } : rest
}

/** What is saved once `change` is made: only the fields it names are stated anew. Pure. */
export function withSignOffEvidenceChange(
  saved: SignOffEvidenceSettings | undefined,
  change: SignOffEvidenceSettings,
): SignOffEvidenceSettings {
  return { ...saved, ...change }
}

function folderProblem(folder: string): string | undefined {
  const error = validateSignOffEvidenceSettings({ folder }).errors[0]
  if (!error) return undefined
  const words = error.replace(FOLDER_ERROR_PREFIX, '')
  return `${words.charAt(0).toUpperCase()}${words.slice(1)}`
}

/**
 * The setting as Settings shows it: the value in use — a project's own over
 * its main group's, field by field — where it comes from while the project
 * states none of it, and the folder as typed with why it cannot be kept. Pure.
 */
export function signOffEvidenceSettingsView(
  input: SignOffEvidenceSettingsInput,
): SignOffEvidenceSettingsView {
  const copy = SIGN_OFF_EVIDENCE_SETTINGS_COPY
  const isProject = input.owner.kind === 'project'
  const inherited = isProject ? input.mainGroup : undefined
  const resolved = resolveSignOffEvidenceSettings(input.saved, inherited)
  const fromGroup =
    isProject &&
    inherited?.type === 'MAIN' &&
    inherited.signOffEvidence !== undefined &&
    Object.keys(input.saved ?? {}).length === 0
  const folder = input.folderDraft ?? resolved.folder
  const problem = input.folderDraft !== undefined ? folderProblem(input.folderDraft) : undefined
  return {
    intro: isProject ? copy.intro : copy.groupIntro,
    ...(fromGroup && inherited ? { source: copy.fromGroup(inherited.title) } : {}),
    mode: resolved.mode,
    modeOptions: [
      { value: 'off', label: copy.off },
      { value: 'required', label: copy.required },
    ],
    folder,
    ...(problem ? { folderProblem: problem } : {}),
    folderDirty: input.folderDraft !== undefined && input.folderDraft !== resolved.folder,
    planMustList: resolved.planMustList,
    missingBlocksApprove: resolved.missingBlocksApprove,
    offLine: copy.offLine,
  }
}
