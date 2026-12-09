import { useState, type ReactNode } from 'react'
import {
  SIGN_OFF_OUTPUT_COPY,
  capabilitySettingsView,
  signOffOutputSettingViews,
  signOffOutputsIntro,
  signOffRecordingSettingRow,
  signOffTemplateChoices,
  type CapabilitySettingsInput,
  type CapabilitySettingsRow,
  type CapabilitySettingsView,
} from 'thefactory-ui/headless'
import {
  CapabilitySettingRow,
  CapabilitySettingsPanel,
  SegmentedControl,
  SignOffOutputSettingsPanel,
} from 'thefactory-ui/web'
import type { Scene, SceneState } from '../showcase/types'

const page = (node: ReactNode) => <div className="w-[720px] max-w-full p-4">{node}</div>
const phone = (node: ReactNode) => <div className="w-[390px] max-w-full p-4">{node}</div>

const noop = () => {}
const kept = async () => true

/** Where the recording-at-sign-off switch sits in a project's or group's Settings. */
type Placement = 'capabilities' | 'outputs' | 'actions'

const PLACEMENTS: readonly Placement[] = ['capabilities', 'outputs', 'actions']

const PLACEMENT_LABELS: Record<Placement, string> = {
  capabilities: 'Own section',
  outputs: 'With sign-off outputs',
  actions: 'In automatic actions',
}

const PLACEMENT_DESCRIPTIONS: Record<Placement, string> = {
  capabilities:
    'Ships. Capabilities gets a Sign-off section under Automatic actions, with this one switch. It is a capability like the others: one badge, one place to look.',
  outputs:
    'The same switch at the top of Sign-off outputs, beside the Slack message and PR text it affects. Capabilities does not list it.',
  actions:
    'One more row under Automatic actions, no new heading. The shortest page, but it reads as something agents do on their own.',
}

const PR_TEXT = { label: 'PR Text', templateNoteId: 'pr', perRepo: true }
const SLACK = { label: 'Slack Message', templateNoteId: 'slack', perRepo: false }
const NOTES = [
  { id: 'pr', label: 'PR text template', kind: 'note' },
  { id: 'slack', label: 'Slack post template', kind: 'note' },
]

const GROUP_ON: CapabilitySettingsInput = {
  scope: 'group',
  groupKind: 'MAIN',
  own: { signOffRecording: true, autoFollowUp: true },
}

const PROJECT_INHERITS: CapabilitySettingsInput = {
  scope: 'project',
  groupTitle: 'Factory',
  inherited: { signOffRecording: true },
  toolSets: { ok: true, content: undefined },
}

const PROJECT_OWN_OFF: CapabilitySettingsInput = {
  scope: 'project',
  groupTitle: 'Factory',
  own: { signOffRecording: false },
  inherited: { signOffRecording: true },
  toolSets: { ok: true, content: undefined },
}

const GROUP_OFF: CapabilitySettingsInput = { scope: 'group', groupKind: 'MAIN' }

const SCOPE_GROUP: CapabilitySettingsInput = {
  scope: 'group',
  groupKind: 'SCOPE',
  own: { signOffRecording: true },
}

const isRecording = (row: CapabilitySettingsRow) =>
  row.action.kind === 'flag' && row.action.key === 'signOffRecording'

/** The view with the recording row left out, for a placement that shows it elsewhere. */
function withoutRecording(view: CapabilitySettingsView): CapabilitySettingsView {
  return {
    ...view,
    sections: view.sections
      .map((section) => ({ ...section, rows: section.rows.filter((row) => !isRecording(row)) }))
      .filter((section) => section.rows.length > 0 || section.note),
  }
}

/** The view with the recording row moved under Automatic actions. */
function recordingInActions(view: CapabilitySettingsView): CapabilitySettingsView {
  const row = signOffRecordingSettingRow(view)
  const rest = withoutRecording(view)
  return {
    ...rest,
    sections: rest.sections.map((section) =>
      section.id === 'flags' && row ? { ...section, rows: [...section.rows, row] } : section,
    ),
  }
}

function Capabilities({ view }: { view: CapabilitySettingsView }) {
  return (
    <CapabilitySettingsPanel
      view={view}
      error={null}
      busy={false}
      onToggle={noop}
      onInherit={noop}
    />
  )
}

function Outputs({ input, recording }: { input: CapabilitySettingsInput; recording?: ReactNode }) {
  const owner =
    input.scope === 'group'
      ? { kind: 'group' as const, groupId: 'factory' }
      : { kind: 'project' as const, projectId: 'web' }
  return (
    <div className="flex flex-col gap-4">
      {recording}
      <SignOffOutputSettingsPanel
        views={signOffOutputSettingViews({
          own: input.scope === 'group' ? [PR_TEXT, SLACK] : [],
          ownNotes: input.scope === 'group' ? NOTES : [],
          notesRead: true,
          ...(input.scope === 'project'
            ? {
                mainGroup: {
                  id: 'factory',
                  title: 'Factory',
                  type: 'MAIN' as const,
                  signOffOutputs: [PR_TEXT, SLACK],
                },
                groupNotes: NOTES,
              }
            : {}),
        })}
        own={input.scope === 'group' ? [PR_TEXT, SLACK] : []}
        choices={signOffTemplateChoices(input.scope === 'group' ? NOTES : [])}
        noNotes={
          input.scope === 'group'
            ? SIGN_OFF_OUTPUT_COPY.noNotesGroup
            : SIGN_OFF_OUTPUT_COPY.noNotesProject
        }
        intro={signOffOutputsIntro(owner, input.scope === 'group' ? 'Factory' : 'Web', 'MAIN')}
        canAdd
        error={null}
        busy={false}
        onSave={kept}
        onRemove={kept}
      />
    </div>
  )
}

/** One placement of the switch, drawn with the real panels. */
function Placed({ placement, input }: { placement: Placement; input: CapabilitySettingsInput }) {
  const view = capabilitySettingsView(input)
  if (placement === 'capabilities') return <Capabilities view={view} />
  if (placement === 'actions') return <Capabilities view={recordingInActions(view)} />
  const row = signOffRecordingSettingRow(view)
  return (
    <div className="flex flex-col gap-8">
      <Outputs
        input={input}
        recording={
          row ? (
            <div className="max-w-2xl rounded-lg border border-(--border-subtle) p-3">
              <CapabilitySettingRow row={row} busy={false} onToggle={noop} onInherit={noop} />
            </div>
          ) : null
        }
      />
      <Capabilities view={withoutRecording(view)} />
    </div>
  )
}

/** The three placements on one board, with the switch above them, for the project and its group. */
function ChoosePlacement() {
  const [placement, setPlacement] = useState<Placement>('capabilities')
  const [scope, setScope] = useState<'project' | 'group'>('project')
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-3">
        <SegmentedControl
          ariaLabel="Placement"
          value={placement}
          onChange={(next) => setPlacement(next as Placement)}
          options={PLACEMENTS.map((value) => ({ value, label: PLACEMENT_LABELS[value] }))}
        />
        <SegmentedControl
          ariaLabel="Settings of"
          value={scope}
          onChange={(next) => setScope(next as 'project' | 'group')}
          options={[
            { value: 'project', label: 'Project' },
            { value: 'group', label: 'Group' },
          ]}
        />
      </div>
      <p className="text-sm text-(--text-secondary)">{PLACEMENT_DESCRIPTIONS[placement]}</p>
      <Placed placement={placement} input={scope === 'project' ? PROJECT_INHERITS : GROUP_ON} />
    </div>
  )
}

const placementStates: SceneState[] = PLACEMENTS.flatMap((placement) => [
  {
    id: `placement-${placement}`,
    title: PLACEMENT_LABELS[placement],
    description: PLACEMENT_DESCRIPTIONS[placement],
    render: () => page(<Placed placement={placement} input={PROJECT_INHERITS} />),
  },
  {
    id: `placement-${placement}-group`,
    title: `${PLACEMENT_LABELS[placement]}, on a group`,
    render: () => page(<Placed placement={placement} input={GROUP_ON} />),
  },
])

export const SIGN_OFF_RECORDING_SETTING_SCENES: Scene[] = [
  {
    id: 'sign-off-recording-setting',
    title: 'Recording at sign-off setting',
    component: 'CapabilitySettingsPanel',
    group: 'Settings',
    wide: true,
    description:
      'The switch that says a person records the work, e.g. a Loom, for the sign-off. Off unless turned on. A project takes its main group’s and can choose for itself. Off removes the recording area, the Loom pill and the walkthrough at sign-off.',
    states: [
      {
        id: 'choose-placement',
        title: 'Pick a placement',
        description: 'The three placements on one board, for a project and for its group.',
        render: () => page(<ChoosePlacement />),
      },
      ...placementStates,
      {
        id: 'group-off',
        title: 'Group, off',
        description: 'Unset is off: the group’s sign-off shows no recording.',
        render: () => page(<Capabilities view={capabilitySettingsView(GROUP_OFF)} />),
      },
      {
        id: 'project-inherits',
        title: 'Project takes its group’s',
        description:
          'On because Factory turns it on. No way back to show: it already follows the group.',
        render: () => page(<Capabilities view={capabilitySettingsView(PROJECT_INHERITS)} />),
      },
      {
        id: 'project-own-off',
        title: 'Project chooses off',
        description:
          'Off on this project over the group’s on, with the way back to Factory’s setting.',
        render: () => page(<Capabilities view={capabilitySettingsView(PROJECT_OWN_OFF)} />),
      },
      {
        id: 'scope-group',
        title: 'Scope group',
        description:
          'Its automatic actions are locked, but this switch stays: the group’s own sign-off reads it.',
        render: () => page(<Capabilities view={capabilitySettingsView(SCOPE_GROUP)} />),
      },
      {
        id: 'phone',
        title: 'On a phone',
        render: () => phone(<Capabilities view={capabilitySettingsView(PROJECT_OWN_OFF)} />),
      },
    ],
  },
]
