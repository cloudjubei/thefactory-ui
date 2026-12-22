import { SIGN_OFF_EVIDENCE_SETTING_LABELS } from 'thefactory-tools/constants'

/** Every word the sign-off evidence setting says. */
export const SIGN_OFF_EVIDENCE_SETTINGS_COPY = {
  heading: SIGN_OFF_EVIDENCE_SETTING_LABELS.mode.label,
  intro: 'Whether sign-off shows an Evidence section with the files the plan promised.',
  groupIntro:
    'Whether sign-off shows an Evidence section with the files the plan promised, for every project of this group that does not set it.',
  fromGroup: (group: string) => `From ${group}`,
  off: 'Off',
  required: 'Required',
  folderField: SIGN_OFF_EVIDENCE_SETTING_LABELS.folder.label,
  folderHint:
    'Starts with ~/ or /. {group}, {ticket} and {story} are filled; without a ticket, the story alone.',
  planMustList: `${SIGN_OFF_EVIDENCE_SETTING_LABELS.planMustList.label} (planning asks for it)`,
  missingBlocksApprove: SIGN_OFF_EVIDENCE_SETTING_LABELS.missingBlocksApprove.label,
  offLine: 'No Evidence section. Proof still runs as the plan says; its files stay on the run.',
  saveFolder: 'Save',
  saveFailed: 'The setting could not be saved.',
  loading: 'Reading the setting…',
} as const
