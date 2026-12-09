import { useState, type ReactNode } from 'react'
import {
  capabilitySettingsView,
  signOffRecordingSettingRow,
  type CapabilitySettingsInput,
  type CapabilitySettingsView,
} from 'thefactory-ui/headless'
import {
  CapabilitySettingsPanel,
  SegmentedControl,
  SignOffOutputSettingsPanel,
  SignOffRecordingSetting,
} from 'thefactory-ui/web'
import type { Scene, SceneState } from '../showcase/types'
import {
  fakeSignOffOutputsProps,
  GROUP_OFF,
  GROUP_ON,
  PROJECT_INHERITS,
  PROJECT_OWN_OFF,
  SCOPE_GROUP,
} from './signOffRecordingSettingFixtures'

const page = (node: ReactNode) => <div className="w-[720px] max-w-full p-4">{node}</div>
const phone = (node: ReactNode) => <div className="w-[390px] max-w-full p-4">{node}</div>

const noop = () => {}

/**
 * Where the recording-at-sign-off switch sits in a project's or group's
 * Settings: `outputs` (B) ships; `capabilities` (A) and `actions` (C) were
 * considered, and are kept here as the record of the choice.
 */
type Placement = 'capabilities' | 'outputs' | 'actions'

const PLACEMENTS: readonly Placement[] = ['outputs', 'capabilities', 'actions']

const PLACEMENT_LABELS: Record<Placement, string> = {
  outputs: 'B · With sign-off outputs (ships)',
  capabilities: 'A · Own section (considered)',
  actions: 'C · In automatic actions (considered)',
}

const PLACEMENT_DESCRIPTIONS: Record<Placement, string> = {
  outputs:
    'Ships (B). The switch heads the sign-off block, above the Slack message and PR text it affects, and that block is the last thing in project and group Settings. Capabilities does not list it.',
  capabilities:
    'Considered (A). Capabilities gets a Sign-off section under Automatic actions, with this one switch.',
  actions:
    'Considered (C). One more row under Automatic actions, no new heading. The shortest page, but it reads as something agents do on their own.',
}

/** A (considered): the recording switch in a Sign-off section of its own in Capabilities. */
function recordingOwnSection(view: CapabilitySettingsView): CapabilitySettingsView {
  return {
    ...view,
    sections: [
      ...view.sections,
      { id: 'sign-off', heading: 'Sign-off', rows: [view.signOffRecording] },
    ],
  }
}

/** C (considered): the recording switch as one more row under Automatic actions. */
function recordingInActions(view: CapabilitySettingsView): CapabilitySettingsView {
  return {
    ...view,
    sections: view.sections.map((section) =>
      section.id === 'flags'
        ? { ...section, rows: [...section.rows, view.signOffRecording] }
        : section,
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
  return (
    <div className="flex flex-col gap-4">
      {recording}
      <SignOffOutputSettingsPanel {...fakeSignOffOutputsProps(input)} />
    </div>
  )
}

/** The sign-off block as Settings shows it, last: the recording switch, then the outputs. */
function SignOffBlock({ input }: { input: CapabilitySettingsInput }) {
  const row = signOffRecordingSettingRow(capabilitySettingsView(input))
  return (
    <Outputs
      input={input}
      recording={
        row ? (
          <SignOffRecordingSetting
            row={row}
            busy={false}
            error={null}
            onToggle={noop}
            onInherit={noop}
          />
        ) : null
      }
    />
  )
}

/** One placement of the switch, drawn with the real panels. */
function Placed({ placement, input }: { placement: Placement; input: CapabilitySettingsInput }) {
  const view = capabilitySettingsView(input)
  if (placement === 'capabilities') return <Capabilities view={recordingOwnSection(view)} />
  if (placement === 'actions') return <Capabilities view={recordingInActions(view)} />
  return (
    <div className="flex flex-col gap-8">
      <Capabilities view={view} />
      <SignOffBlock input={input} />
    </div>
  )
}

/** The sections a project's and a group's Settings show before the sign-off block, by name. */
const SECTIONS_BEFORE: Record<'project' | 'group', readonly string[]> = {
  project: [
    'Tickets',
    'Devices',
    'Serving',
    'Host checks',
    'MCP servers',
    'Delivery',
    'Agent types',
    'Capabilities',
    'Tools',
  ],
  group: [
    'Tickets',
    'Slack',
    'Recordings',
    'Ticket tabs',
    'MCP servers',
    'Delivery',
    'Agent types',
    'Capabilities',
    'Tools',
  ],
}

/** A whole Settings column: the other sections by name, then the sign-off block, last. */
function SettingsColumn({ input }: { input: CapabilitySettingsInput }) {
  return (
    <div className="flex flex-col gap-6">
      {SECTIONS_BEFORE[input.scope].map((name) => (
        <div
          key={name}
          className="max-w-2xl rounded-lg border border-dashed border-(--border-subtle) px-3 py-2 text-sm text-(--text-muted)"
        >
          {name}
        </div>
      ))}
      <SignOffBlock input={input} />
    </div>
  )
}

/** The three placements on one board, with the switch above them, for the project and its group. */
function ChoosePlacement() {
  const [placement, setPlacement] = useState<Placement>('outputs')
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
    component: 'SignOffOutputSettings, SignOffRecordingSetting, SignOffOutputSettingsPanel',
    group: 'Settings',
    wide: true,
    description:
      'The switch that says a person records the work, e.g. a Loom, for the sign-off. Off unless turned on. A project takes its main group’s and can choose for itself. Off removes the recording area, the Loom pill and the walkthrough at sign-off. It heads the sign-off block — with the sign-off outputs — which is the last thing in project and group Settings (placement B).',
    states: [
      {
        id: 'settings-project-last',
        title: 'Project Settings: the sign-off block last',
        description:
          'The whole column: every other section first, then the recording switch and the sign-off outputs.',
        render: () => page(<SettingsColumn input={PROJECT_INHERITS} />),
      },
      {
        id: 'settings-group-last',
        title: 'Group Settings: the sign-off block last',
        render: () => page(<SettingsColumn input={GROUP_ON} />),
      },
      {
        id: 'group-off',
        title: 'Group, off',
        description: 'Unset is off: the group’s sign-off shows no recording.',
        render: () => page(<SignOffBlock input={GROUP_OFF} />),
      },
      {
        id: 'project-inherits',
        title: 'Project takes its group’s',
        description:
          'On because Factory turns it on. No way back to show: it already follows the group.',
        render: () => page(<SignOffBlock input={PROJECT_INHERITS} />),
      },
      {
        id: 'project-own-off',
        title: 'Project chooses off',
        description:
          'Off on this project over the group’s on, with the way back to Factory’s setting.',
        render: () => page(<SignOffBlock input={PROJECT_OWN_OFF} />),
      },
      {
        id: 'scope-group',
        title: 'Scope group',
        description:
          'Its automatic actions are locked, but this switch stays: the group’s own sign-off reads it.',
        render: () => page(<SignOffBlock input={SCOPE_GROUP} />),
      },
      {
        id: 'phone',
        title: 'On a phone',
        render: () => phone(<SignOffBlock input={PROJECT_OWN_OFF} />),
      },
      {
        id: 'choose-placement',
        title: 'The placements weighed',
        description:
          'The record of the choice: B ships; A and C were considered. Switch between them for a project and its group.',
        render: () => page(<ChoosePlacement />),
      },
      ...placementStates,
    ],
  },
]
