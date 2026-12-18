import { useState } from 'react'
import { ModelChip, StopFindingCard } from 'thefactory-ui/web'
import LaunchManagerChip from '../../src/web/compound/chat/LaunchManagerChip'
import { RunManagerChip } from '../../src/web/compound/process/RunManagerChip'
import type { Scene } from '../showcase/types'
import {
  HEAD_RUN,
  STOP_FINDING_CASES,
  headManagerBudget,
  headManagerView,
  stopFindingCase,
  stopFindingOf,
  type StopFindingCase,
} from './managerFindingsFixtures'
import { boardLaunchChipProps, useBoardManagerDefaults } from './supervisorQueueFixtures'

function Finding({ which }: { which: StopFindingCase }) {
  return (
    <div className="w-[520px] max-w-full">
      <StopFindingCard finding={stopFindingOf(which)} />
    </div>
  )
}

function AllFindings() {
  return (
    <div className="flex w-[520px] max-w-full flex-col gap-2">
      {STOP_FINDING_CASES.map((c) => (
        <StopFindingCard key={c.id} finding={stopFindingOf(c.id)} />
      ))}
    </div>
  )
}

function Head() {
  return (
    <div className="flex w-[640px] max-w-full items-center gap-2 rounded-md border border-(--border-subtle) bg-(--surface-base) px-3 py-2">
      <span className="mr-auto text-[13px] font-semibold text-(--text-primary)">
        {HEAD_RUN.title}
      </span>
      <RunManagerChip view={headManagerView()} budget={headManagerBudget()} />
    </div>
  )
}

function Defaults({ open }: { open: boolean }) {
  const defaults = useBoardManagerDefaults()
  const [key] = useState(open ? 'open' : 'folded')
  return (
    <div className="w-[390px] max-w-full rounded-lg border border-(--border-subtle) bg-(--surface-base) px-2.5 py-2">
      <LaunchManagerChip
        key={key}
        view={defaults.view}
        modelSlot={defaults.modelSlot}
        renderModelChip={(slot) => <ModelChip {...boardLaunchChipProps(slot)} />}
        defaultOpen={open}
        onLimit={defaults.onLimit}
        onAutonomy={defaults.onAutonomy}
        fallback={{
          slot: defaults.fallbackSlot,
          line: defaults.fallbackLine,
          ...(defaults.hasFallback ? { onClear: defaults.clearFallback } : {}),
        }}
      />
    </div>
  )
}

export const MANAGER_FINDING_SCENES: Scene[] = [
  {
    id: 'stop-finding-card',
    title: 'What was found on a stop',
    component: 'StopFindingCard · stopFindingOfManager · stopFindingOfPlan · runStopFinding',
    group: 'Process',
    description:
      'The one card every stop’s finding shows on — the supervisor’s ask in its drawer, a run’s “Needs you”, an ask in the chat. The run’s manager ends each turn with its finding: “Did” in green (what it did, why behind Why), “Asks” in purple (its question, its ready answer boxed, the others after “Or”, the evidence it points at), “Already built” in orange (what to drop, and the commits, files and features it points at). A plan at its gate that shows the work built reads the same way, with no agent. The supervisor finds nothing itself: it has no model.',
    states: [
      ...STOP_FINDING_CASES.map((item) => ({
        id: item.id,
        title: item.label,
        description: item.note,
        render: () => <Finding key={item.id} which={item.id} />,
      })),
      {
        id: 'all',
        title: 'All four',
        description: 'The four kinds stacked, as they compare.',
        render: () => <AllFindings />,
      },
    ],
    controls: [
      {
        id: 'case',
        label: 'Finding',
        kind: 'choice',
        options: STOP_FINDING_CASES.map(({ id, label }) => ({ id, label })),
        default: 'ask',
      },
    ],
    play: (values) => (
      <Finding key={stopFindingCase(values.case)} which={stopFindingCase(values.case)} />
    ),
  },
  {
    id: 'run-head-manager-chip',
    title: 'Run head: one manager chip',
    component: 'RunManagerChip',
    group: 'Process',
    description:
      'A run’s head shows one chip for who looks after it: “Manager · Opus 5.5”, how far it goes and its limits on hover. There is no Supervisor switch on a run any more: the supervisor runs by rules and wakes the run’s manager for anything needing judgement.',
    states: [{ id: 'parked', title: 'Waiting at its sign-off', render: () => <Head /> }],
  },
  {
    id: 'scope-manager-defaults',
    title: 'Manager defaults (supervisor drawer)',
    component: 'LaunchManagerChip · useScopeManagerDefaults · ModelChip (launch)',
    group: 'Process',
    description:
      'A scope’s manager defaults, as the supervisor’s drawer edits them on the launch card’s own manager chip: folded to “Manager · model” with how far it goes and its limits; open, the model and the fallback model a credit stop moves a run to on the launch model chip, with Clear, how far it goes and each limit. Every pick applies at once and is saved behind it.',
    states: [
      { id: 'folded', title: 'Folded', render: () => <Defaults open={false} /> },
      { id: 'open', title: 'Open, fallback set', render: () => <Defaults open /> },
    ],
  },
]
