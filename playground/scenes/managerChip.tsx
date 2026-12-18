import { useState } from 'react'
import type { ProcessManagerLimits } from 'thefactory-tools/types'
import {
  processManagerBudgetView,
  processRunManagerView,
  type ProcessManagerRaise,
} from 'thefactory-ui/headless'
import { RunManagerChip } from 'thefactory-ui/web'
// The callout is drawn open beside the chip from the source, as the cost chip's scene does.
import RunManagerLimits from '../../src/web/compound/process/RunManagerLimits'
import type { Scene } from '../showcase/types'
import {
  MANAGER_CHIP_ALSO_FOR,
  MANAGER_CHIP_CASES,
  MANAGER_CHIP_NOW,
  MANAGER_CHIP_RAISED,
  MANAGER_CHIP_RUN,
  managerChipCase,
  type ManagerChipCase,
} from './managerChipFixtures'

/**
 * The run head's Manager chip in the case's state. Apply raises the shown
 * limits in the page at once, as the store does; nothing is sent.
 */
function ManagerChipCaseView({ which }: { which: ManagerChipCase }) {
  const [raised, setRaised] = useState<Partial<ProcessManagerLimits>>(
    which === 'raise-applied' ? MANAGER_CHIP_RAISED : {},
  )
  const view = processRunManagerView(MANAGER_CHIP_RUN, MANAGER_CHIP_NOW)
  const budget = processManagerBudgetView(MANAGER_CHIP_RUN, raised)
  const raise: ProcessManagerRaise = {
    apply: async (limits) => {
      setRaised((was) => ({ ...was, ...limits }))
      return true
    },
    applying: false,
    error: null,
    alsoFor: MANAGER_CHIP_ALSO_FOR,
  }
  return (
    <div className="flex w-[720px] max-w-full flex-col gap-2 rounded-lg border border-(--border-subtle) bg-(--surface-base) p-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="mr-auto text-[13px] font-semibold text-(--text-primary)">
          {MANAGER_CHIP_RUN.title}
        </span>
        <RunManagerChip view={view} budget={budget} raise={raise} />
      </div>
      {which === 'chip-closed' ? null : (
        <div className="self-end rounded-lg border border-(--border-subtle) bg-(--surface-raised) p-3 shadow-md">
          <RunManagerLimits
            key={which}
            view={view}
            budget={budget}
            raise={raise}
            initialRaising={which === 'raise-form'}
            {...(which === 'raise-form' ? { initialDraft: MANAGER_CHIP_RAISED } : {})}
          />
        </div>
      )}
    </div>
  )
}

/**
 * The run head's Manager chip and its limits callout, on fake data.
 *
 * Web, no login: /?scene=run-manager-chip&state=chip-closed|callout-open|raise-form|raise-applied
 * Native: ?view=run-manager-chip&chip=…
 */
export const MANAGER_CHIP_SCENES: Scene[] = [
  {
    id: 'run-manager-chip',
    title: 'Run: Manager chip and its limits',
    component: 'RunManagerChip · RunManagerLimits',
    group: 'Process',
    description:
      'The run page has no Run | Manager switch. The Manager chip in the run head opens its limits the way the cost chip opens its details: hover or focus shows them, a click pins them (a sheet on a phone). Once a limit is used up the chip’s dot turns the stuck colour and the callout leads with why the manager handed over (“Handed to you: its 5 questions are used up.”), then a bar per limit with the used-up one first, Cost so far and Raise limits. Raise limits turns the limits into steppers (questions by 1, turns by 5, spend by $5, time by 30m, never below the limit or what was used), with a tick box to keep them for new runs in the project, or the group for a group run’s leg. Apply to this run shows the new limits at once and sends only the ones that changed; a refusal puts them back with why.',
    states: MANAGER_CHIP_CASES.map((item) => ({
      id: item.id,
      title: item.label,
      description: item.note,
      render: () => <ManagerChipCaseView key={item.id} which={item.id} />,
    })),
    controls: [
      {
        id: 'chip',
        label: 'Manager chip',
        kind: 'choice',
        options: MANAGER_CHIP_CASES.map(({ id, label }) => ({ id, label })),
        default: 'callout-open',
      },
    ],
    presets: [{ id: 'raise', name: 'Raise limits', values: { chip: 'raise-form' } }],
    play: (values) => (
      <ManagerChipCaseView key={values.chip} which={managerChipCase(values.chip)} />
    ),
  },
]
