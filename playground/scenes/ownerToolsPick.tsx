import { useMemo, useState, type ReactNode } from 'react'
import type { ProcessStep } from 'thefactory-tools/types'
import {
  PROCESS_KIND_BLURB,
  processLaunchDraft,
  processLaunchProblem,
  processLaunchRepos,
  processRunAskView,
  type ProcessLaunchDraft,
  type ToolsFileRef,
  type ToolsTreeRoot,
} from 'thefactory-ui/headless'
import { ProcessScriptPick, Surface, ToolsFilePicker } from 'thefactory-ui/web'
import ProcessLaunchFields from '../../src/web/compound/chat/ProcessLaunchFields'
import ToolAskCard from '../../src/web/compound/chat/ToolAskCard'
import type { Scene } from '../showcase/types'
import {
  GROUP_ROOT,
  PICKED_SCRIPT,
  PROJECT_ROOT,
  SCRIPT_DEFINITION_INPUTS,
  SCRIPT_STEP,
  TRIAL_INPUTS,
} from './ownerToolsFixtures'

const noop = () => {}
const BOTH = [PROJECT_ROOT, GROUP_ROOT]
const REPOS = processLaunchRepos({ kind: 'project', projectId: 'acme-web' }, undefined)

function Where({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex w-full max-w-[560px] flex-col gap-2 pb-6">
      <span className="text-[10px] font-semibold uppercase tracking-wider text-(--text-muted)">
        {title}
      </span>
      {children}
    </div>
  )
}

/** The launch card of a process whose journey script is a tools file. */
function LaunchCard({ picked }: { picked: ToolsFileRef | undefined }) {
  const [draft, setDraft] = useState<ProcessLaunchDraft>(() =>
    processLaunchDraft(TRIAL_INPUTS, REPOS, {
      persona: 'A shop owner trying Acme for the first time, on a phone.',
      ...(picked ? { script: picked } : {}),
    }),
  )
  const problem = useMemo(() => processLaunchProblem(TRIAL_INPUTS, draft), [draft])
  return (
    <Where title="Launch card">
      <ToolAskCard
        view={processRunAskView('Persona trial')}
        busy={false}
        onApprove={noop}
        onDeny={noop}
        onLater={noop}
      >
        <ProcessLaunchFields
          inputs={TRIAL_INPUTS}
          draft={draft}
          repos={REPOS}
          problem={problem}
          marked={false}
          notes={[]}
          busy={false}
          toolsRoots={BOTH}
          onChange={setDraft}
        />
      </ToolAskCard>
    </Where>
  )
}

/** The picker with its trees open, as Choose opens it under the field. */
function PickerOpen({ roots, picked }: { roots: ToolsTreeRoot[]; picked?: ToolsFileRef }) {
  const [value, setValue] = useState<ToolsFileRef | undefined>(picked)
  return (
    <Where title="Launch card · Choose open">
      <Surface className="p-3 pb-6">
        <ToolsFilePicker label="Script" value={value} roots={roots} onPick={setValue} defaultOpen />
      </Surface>
    </Where>
  )
}

/** A script step in the process editor, where its script comes from. */
function EditorStep({ start }: { start: ProcessStep }) {
  const [step, setStep] = useState(start)
  return (
    <Where title="Process editor · script step">
      <Surface className="space-y-2 p-3">
        <div className="text-[12.5px] font-medium text-(--text-primary)">{step.name}</div>
        <div className="text-[11px] text-(--text-secondary)">{PROCESS_KIND_BLURB.script}</div>
        <ProcessScriptPick
          definition={{ inputs: SCRIPT_DEFINITION_INPUTS }}
          step={step}
          roots={BOTH}
          onChange={setStep}
        />
      </Surface>
    </Where>
  )
}

const INPUT_STEP: ProcessStep = {
  ...SCRIPT_STEP,
  script: { note: 'journey', inputs: { PERSONA: 'persona' } },
} as ProcessStep

export const OWNER_TOOLS_PICK_SCENES: Scene[] = [
  {
    id: 'owner-tools-pick',
    title: 'Pick a tools file',
    component: 'ToolsFilePicker, ProcessLaunchFields, ProcessScriptPick',
    group: 'Process',
    description:
      'Where a process reads a tools file — a launch input of kind tools-file, or a script step’s script — the field shows the file picked and whose tools it is in, and Choose opens the tools, one tree per owner, the project’s first (under the field on web, a sheet on a phone). The pick is sent to the launch as { tools, path }. In the process editor a script step reads its script from a tools file picked here, or from a launch input (a note or a tools file).',
    states: [
      {
        id: 'launch',
        title: 'Launch card · file picked',
        description: 'The trial’s script picked from Acme web Tools.',
        render: () => <LaunchCard picked={PICKED_SCRIPT} />,
      },
      {
        id: 'launch-empty',
        title: 'Launch card · nothing picked',
        description: 'No file picked yet; Choose opens the tools.',
        render: () => <LaunchCard picked={undefined} />,
      },
      {
        id: 'open-both',
        title: 'Choose open · project and group tools',
        description: 'One tree per owner, the project’s first, the picked file marked.',
        render: () => <PickerOpen roots={BOTH} picked={PICKED_SCRIPT} />,
      },
      {
        id: 'open-project',
        title: 'Choose open · project tools only',
        description: 'The group has no tools: the project’s tree alone.',
        render: () => <PickerOpen roots={[PROJECT_ROOT]} />,
      },
      {
        id: 'open-group',
        title: 'Choose open · group launch',
        description: 'A launch in the group picks from the group’s tools alone.',
        render: () => <PickerOpen roots={[GROUP_ROOT]} />,
      },
      {
        id: 'editor',
        title: 'Process editor · tools file',
        description: 'A script step whose script is a file of the tools.',
        render: () => <EditorStep start={SCRIPT_STEP} />,
      },
      {
        id: 'editor-input',
        title: 'Process editor · launch input',
        description:
          'The same step reading its script from a launch input (a note or a tools file).',
        render: () => <EditorStep start={INPUT_STEP} />,
      },
    ],
  },
]
