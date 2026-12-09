import {
  SIGN_OFF_OUTPUT_COPY,
  signOffOutputSettingViews,
  signOffOutputsIntro,
  signOffTemplateChoices,
  type CapabilitySettingsInput,
} from 'thefactory-ui/headless'

const PR_TEXT = { label: 'PR Text', templateNoteId: 'pr', perRepo: true }
const SLACK = { label: 'Slack Message', templateNoteId: 'slack', perRepo: false }
const NOTES = [
  { id: 'pr', label: 'PR text template', kind: 'note' },
  { id: 'slack', label: 'Slack post template', kind: 'note' },
]

const kept = async () => true

/** A main group that records its work at sign-off and follows up on its own. */
export const GROUP_ON: CapabilitySettingsInput = {
  scope: 'group',
  groupKind: 'MAIN',
  own: { signOffRecording: true, autoFollowUp: true },
}

/** A project that takes its main group's recording. */
export const PROJECT_INHERITS: CapabilitySettingsInput = {
  scope: 'project',
  groupTitle: 'Factory',
  inherited: { signOffRecording: true },
  toolSets: { ok: true, content: undefined },
}

/** A project that turns the recording off over its main group's on. */
export const PROJECT_OWN_OFF: CapabilitySettingsInput = {
  scope: 'project',
  groupTitle: 'Factory',
  own: { signOffRecording: false },
  inherited: { signOffRecording: true },
  toolSets: { ok: true, content: undefined },
}

/** A main group that never set it. */
export const GROUP_OFF: CapabilitySettingsInput = { scope: 'group', groupKind: 'MAIN' }

/** A scope group that records its own sign-off. */
export const SCOPE_GROUP: CapabilitySettingsInput = {
  scope: 'group',
  groupKind: 'SCOPE',
  own: { signOffRecording: true },
}

/**
 * The sign-off outputs panel's props for the project or the group of `input`:
 * the group's PR text and Slack message, which a project takes from it.
 */
export function fakeSignOffOutputsProps(input: CapabilitySettingsInput) {
  const group = input.scope === 'group'
  const owner = group
    ? { kind: 'group' as const, groupId: 'factory' }
    : { kind: 'project' as const, projectId: 'web' }
  return {
    views: signOffOutputSettingViews({
      own: group ? [PR_TEXT, SLACK] : [],
      ownNotes: group ? NOTES : [],
      notesRead: true,
      ...(group
        ? {}
        : {
            mainGroup: {
              id: 'factory',
              title: 'Factory',
              type: 'MAIN' as const,
              signOffOutputs: [PR_TEXT, SLACK],
            },
            groupNotes: NOTES,
          }),
    }),
    own: group ? [PR_TEXT, SLACK] : [],
    choices: signOffTemplateChoices(group ? NOTES : []),
    noNotes: group ? SIGN_OFF_OUTPUT_COPY.noNotesGroup : SIGN_OFF_OUTPUT_COPY.noNotesProject,
    intro: signOffOutputsIntro(owner, group ? 'Factory' : 'Web', 'MAIN'),
    canAdd: true,
    error: null,
    busy: false,
    onSave: kept,
    onRemove: kept,
  }
}
