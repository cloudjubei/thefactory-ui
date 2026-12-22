import type {
  ProcessParkChoice,
  SignOffEvidenceListing,
  SignOffEvidenceRow,
} from 'thefactory-tools/types'
import type { SignOffEvidenceSettingsInput } from 'thefactory-ui/headless'

const RECORDING: SignOffEvidenceRow = {
  title: 'Widget collapsed and opened',
  kind: 'recording',
  state: 'filed',
  evidenceId: 'ev-widget',
  evidenceKind: 'recording',
  mediaType: 'video/mp4',
  bytes: 4_404_019,
  capturedOn: 'Pixel 4 emulator',
  fileName: '1-widget-collapsed-and-opened.mp4',
}

const ACTIONS: SignOffEvidenceRow = {
  title: 'All actions done',
  kind: 'screenshot',
  state: 'filed',
  evidenceId: 'ev-actions',
  evidenceKind: 'screenshot',
  mediaType: 'image/png',
  bytes: 412_160,
  capturedOn: 'Pixel 4 emulator',
  fileName: '2-all-actions-done.png',
}

const CHECK_IN: SignOffEvidenceRow = {
  title: 'Check-in at the venue not clickable',
  kind: 'screenshot',
  state: 'filed',
  evidenceId: 'ev-check-in',
  evidenceKind: 'screenshot',
  mediaType: 'image/png',
  bytes: 398_336,
  capturedOn: 'Pixel 4 emulator',
  fileName: '3-check-in-at-the-venue-not-clickable.png',
}

const ERROR_423: SignOffEvidenceRow = {
  title: 'Error 423 hides the widget',
  kind: 'screenshot',
  state: 'missing',
}

const OFFLINE: SignOffEvidenceRow = {
  title: 'Offline banner shown',
  kind: 'recording',
  state: 'missing',
}

const listing = (
  rows: SignOffEvidenceRow[],
  missingBlocksApprove = false,
): SignOffEvidenceListing => ({
  required: true,
  missingBlocksApprove,
  folder: '~/Documents/Work/covision-evidence/4638-actions-widget',
  rows,
  filed: rows.filter((row) => row.state === 'filed').length,
  total: rows.length,
})

/** Each state of the Evidence section, by its id. */
export const SIGN_OFF_EVIDENCE_LISTINGS = {
  'all-filed': listing([RECORDING, ACTIONS, CHECK_IN]),
  'one-missing': listing([RECORDING, ACTIONS, CHECK_IN, ERROR_423]),
  'several-missing': listing([RECORDING, ACTIONS, ERROR_423, OFFLINE]),
  'missing-blocks-approve': listing([RECORDING, ACTIONS, CHECK_IN, ERROR_423], true),
} as const satisfies Record<string, SignOffEvidenceListing>

export type SignOffEvidenceStateId = keyof typeof SIGN_OFF_EVIDENCE_LISTINGS

/** The sign-off's answers: Approve, Send back, Reject. */
export const SIGN_OFF_EVIDENCE_CHOICES: readonly ProcessParkChoice[] = [
  { choice: 'approve', label: 'Approve', detail: 'Bring the work into dev.', primary: true },
  {
    choice: 'request-changes',
    label: 'Send back',
    detail: 'Send the work back with a note for the fix.',
  },
  { choice: 'reject', label: 'Reject', detail: 'Close the run without bringing the work in.' },
]

const PROJECT = { kind: 'project' as const, projectId: 'covision-android' }
const GROUP = { kind: 'group' as const, groupId: 'covision' }

/** Each state of the setting, by its id. */
export const SIGN_OFF_EVIDENCE_SETTING_STATES = {
  off: { owner: PROJECT, saved: undefined },
  required: {
    owner: PROJECT,
    saved: { mode: 'required', folder: '~/Documents/Work/covision-evidence/{ticket}-{story}' },
  },
  'from-group': {
    owner: PROJECT,
    saved: undefined,
    mainGroup: { title: 'Covision', type: 'MAIN', signOffEvidence: { mode: 'required' } },
  },
  'group-required': {
    owner: GROUP,
    saved: { mode: 'required', missingBlocksApprove: true },
  },
  'folder-problem': {
    owner: PROJECT,
    saved: { mode: 'required' },
    folderDraft: 'evidence/{ticket}-{story}',
  },
} as const satisfies Record<string, SignOffEvidenceSettingsInput>

export type SignOffEvidenceSettingStateId = keyof typeof SIGN_OFF_EVIDENCE_SETTING_STATES
