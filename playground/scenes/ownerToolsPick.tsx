import { useMemo, useState, type ReactNode } from 'react'
import type { ProcessStep } from 'thefactory-tools/types'
import {
  PROCESS_KIND_BLURB,
  ProjectsContext,
  patchToolsChipOf,
  processLaunchDraft,
  processLaunchProblem,
  processLaunchRepos,
  processRunAskView,
  type ProcessLaunchDraft,
  type ProcessVariantFact,
  type ToolsFileRef,
  type ToolsTreeRoot,
} from 'thefactory-ui/headless'
import { ProcessScriptPick, Surface, ToolsFilePicker } from 'thefactory-ui/web'
import ProcessLaunchFields from '../../src/web/compound/chat/ProcessLaunchFields'
import ToolAskCard from '../../src/web/compound/chat/ToolAskCard'
import { VariantFacts } from '../../src/web/compound/process/ProcessVariantReport'
import type { Scene } from '../showcase/types'
import {
  GROUP_ROOT,
  PATCH_NOTES,
  PATCH_READ_FROM,
  PICKED_SCRIPT,
  PROJECT_ROOT,
  SCRIPT_DEFINITION_INPUTS,
  SCRIPT_STEP,
  TRIAL_INPUTS,
  VARIANT_PATCH_EMPTY,
  VARIANT_PATCH_FOLDED,
  VARIANT_PATCH_INPUTS,
  VARIANT_PATCH_PICKED,
  projectsValue,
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

/** The launch card of a process that tries variants, each a ref with a patch from a note or a tools file. */
function VariantPatchCard({ values }: { values: Record<string, unknown> }) {
  const [draft, setDraft] = useState<ProcessLaunchDraft>(() =>
    processLaunchDraft(VARIANT_PATCH_INPUTS, REPOS, values),
  )
  const problem = useMemo(() => processLaunchProblem(VARIANT_PATCH_INPUTS, draft), [draft])
  return (
    <Where title="Launch card · variants">
      <ToolAskCard
        view={processRunAskView('Compare versions')}
        busy={false}
        onApprove={noop}
        onDeny={noop}
        onLater={noop}
      >
        <ProcessLaunchFields
          inputs={VARIANT_PATCH_INPUTS}
          draft={draft}
          repos={REPOS}
          problem={problem}
          marked={false}
          notes={PATCH_NOTES}
          busy={false}
          toolsRoots={BOTH}
          onChange={setDraft}
        />
      </ToolAskCard>
    </Where>
  )
}

const READ_FACTS: ProcessVariantFact[] = [
  { key: 'ref', kind: 'ref', text: 'b71f03d' },
  { key: 'patch', kind: 'tools', file: patchToolsChipOf({ patchFrom: PATCH_READ_FROM })! },
]

const NAMED_FACTS: ProcessVariantFact[] = [
  { key: 'ref', kind: 'ref', text: 'b71f03d' },
  {
    key: 'patch',
    kind: 'tools',
    file: patchToolsChipOf({
      patchTools: { tools: 'group', path: 'patches/staging-endpoints.patch' },
    })!,
  },
]

/** A variant's refs and patch as its lane and its report section show them. */
function PatchFacts() {
  const value = useMemo(() => projectsValue(), [])
  return (
    <ProjectsContext.Provider value={value}>
      <Where title="Variant lane · read at the run's tools">
        <Surface className="p-3">
          <VariantFacts facts={READ_FACTS} />
        </Surface>
      </Where>
      <Where title="Variant lane · named, not read yet">
        <Surface className="p-3">
          <VariantFacts facts={NAMED_FACTS} />
        </Surface>
      </Where>
    </ProjectsContext.Provider>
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
  {
    id: 'variant-patch-tools',
    title: 'Variant patch from tools',
    component: 'ProcessLaunchFields, ToolsFilePicker, ToolsFileChip, VariantFacts',
    group: 'Process',
    description:
      'A variant’s patch comes from a note or, once there are tools, from a tools file: the switch over the patch field picks where, and Tools file opens the same picker as a tools-file input (one tree per owner, the project’s first). The launch sends { patchTools: { tools, path } }. Wherever a patch from tools shows — the folded variant row, a variant’s lane and report section — it is the owner’s tools chip with the wrench and the path, with the commit once the run read it.',
    states: [
      {
        id: 'launch-empty',
        title: 'Launch · patch not picked',
        description:
          'A variant opened, its patch from a note by default, with the switch to a tools file.',
        render: () => <VariantPatchCard values={VARIANT_PATCH_EMPTY} />,
      },
      {
        id: 'launch-picked',
        title: 'Launch · patch from a tools file',
        description: 'The group tools’ staging patch picked; the switch shows Tools file.',
        render: () => <VariantPatchCard values={VARIANT_PATCH_PICKED} />,
      },
      {
        id: 'launch-folded',
        title: 'Launch · variants folded',
        description:
          'One variant patched from a note, one from the group’s tools, each on one line.',
        render: () => <VariantPatchCard values={VARIANT_PATCH_FOLDED} />,
      },
      {
        id: 'run-facts',
        title: 'Lane and report',
        description:
          'Read at the commit the run pinned its tools at: the owner’s chip, the path and the commit. Before it is read: the owner and the path.',
        render: () => <PatchFacts />,
      },
    ],
  },
]
