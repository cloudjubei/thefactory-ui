import { useState } from 'react'
import { PROCESS_RUN_TERMINAL_STATUSES } from 'thefactory-tools/constants'
import type { ProcessManagerLimits } from 'thefactory-tools/types'
import {
  processGroupRunManagerView,
  processManagerBudgetView,
  processManagerRaisable,
  processManagerRaiseOffer,
  processRunManagerView,
  type ProcessManagerRaise,
} from 'thefactory-ui/headless'
import { RunManagerChip } from 'thefactory-ui/web'
// The callout is drawn open beside the chip from the source, as the cost chip's scene does.
import RunManagerLimits from '../../src/web/compound/process/RunManagerLimits'
import { ProcessGroupRunHeader } from '../../src/web/compound/process/ProcessGroupPipeline'
import RunChatButton from '../../src/web/compound/process/RunChatButton'
import type { OverflowMenuItem } from '../../src/web/compound/OverflowMenu'
import { IconDelete } from '../../src/web/icons'
import type { Scene } from '../showcase/types'
import {
  MANAGER_CHIP_ALSO_FOR,
  MANAGER_CHIP_CASES,
  MANAGER_CHIP_ENDED_CASES,
  MANAGER_CHIP_GROUP,
  MANAGER_CHIP_GROUP_ALSO_FOR,
  MANAGER_CHIP_GROUP_CASES,
  MANAGER_CHIP_GROUP_ENDED,
  MANAGER_CHIP_GROUP_RAISED,
  MANAGER_CHIP_NOW,
  MANAGER_CHIP_RAISED,
  MANAGER_CHIP_REFUSED,
  MANAGER_CHIP_RUN,
  MANAGER_CHIP_RUN_ENDED,
  MANAGER_CHIP_VARIANT,
  managerChipCase,
  type ManagerChipCase,
} from './managerChipFixtures'
import { OnFixtures } from './onFixtures'

const noop = () => undefined

/** An ended group run's ⋯ menu, as its page builds it. */
const ENDED_MENU: OverflowMenuItem[] = [
  {
    key: 'delete',
    label: 'Delete group run…',
    icon: <IconDelete className="size-4" />,
    destructive: true,
    onSelect: noop,
  },
]

/**
 * A group run's own Manager chip in the group run's real header, the callout
 * drawn open below it; Apply raises the shown limits in the page.
 */
function GroupManagerChipCaseView({ which }: { which: ManagerChipCase }) {
  const [raised, setRaised] = useState<Partial<ProcessManagerLimits>>({})
  const group = MANAGER_CHIP_ENDED_CASES.includes(which)
    ? MANAGER_CHIP_GROUP_ENDED
    : MANAGER_CHIP_GROUP
  const view = processGroupRunManagerView(group)
  const budget = processManagerBudgetView(group, raised)
  const raise: ProcessManagerRaise = {
    apply: async (limits) => {
      setRaised((was) => ({ ...was, ...limits }))
      return true
    },
    applying: false,
    error: MANAGER_CHIP_REFUSED[which] ?? null,
    alsoFor: MANAGER_CHIP_GROUP_ALSO_FOR,
  }
  const width = which === 'group-run-phone' ? 390 : 720
  const open =
    which === 'group-run-callout' ||
    which === 'group-run-raise-form' ||
    MANAGER_CHIP_ENDED_CASES.includes(which)
  const offer = processManagerRaiseOffer(raise, processManagerRaisable(group))
  const manager = { view, budget, ...offer }
  const ended = PROCESS_RUN_TERMINAL_STATUSES.includes(group.status)
  return (
    <OnFixtures>
      <div className="flex flex-col gap-2" style={{ width, maxWidth: '100%' }}>
        <div className="overflow-hidden rounded-lg border border-(--border-subtle)">
          <ProcessGroupRunHeader
            group={group}
            now={MANAGER_CHIP_NOW}
            manager={manager}
            chat={<RunChatButton onOpen={noop} unread={false} />}
            {...(ended ? {} : { onStop: noop })}
            menu={ended ? ENDED_MENU : []}
          />
        </div>
        {open ? (
          <div className="self-end rounded-lg border border-(--border-subtle) bg-(--surface-raised) p-3 shadow-md">
            <RunManagerLimits
              key={which}
              view={view}
              budget={budget}
              {...offer}
              initialRaising={which === 'group-run-raise-form'}
              {...(which === 'group-run-raise-form'
                ? { initialDraft: MANAGER_CHIP_GROUP_RAISED }
                : {})}
            />
          </div>
        ) : null}
      </div>
    </OnFixtures>
  )
}

/**
 * The run head's Manager chip in the case's state. Apply raises the shown
 * limits in the page at once, as the store does; nothing is sent.
 */
function ManagerChipCaseView({ which }: { which: ManagerChipCase }) {
  if (MANAGER_CHIP_GROUP_CASES.includes(which)) return <GroupManagerChipCaseView which={which} />
  return <RunManagerChipCaseView which={which} />
}

function RunManagerChipCaseView({ which }: { which: ManagerChipCase }) {
  const [raised, setRaised] = useState<Partial<ProcessManagerLimits>>(
    which === 'raise-applied' ? MANAGER_CHIP_RAISED : {},
  )
  const run = MANAGER_CHIP_ENDED_CASES.includes(which) ? MANAGER_CHIP_RUN_ENDED : MANAGER_CHIP_RUN
  const view = processRunManagerView(run, MANAGER_CHIP_NOW)
  const budget = processManagerBudgetView(run, raised)
  const raise: ProcessManagerRaise = {
    apply: async (limits) => {
      setRaised((was) => ({ ...was, ...limits }))
      return true
    },
    applying: false,
    error: MANAGER_CHIP_REFUSED[which] ?? null,
    alsoFor: MANAGER_CHIP_ALSO_FOR,
  }
  const offer = processManagerRaiseOffer(raise, processManagerRaisable(run))
  return (
    <div className="flex w-[720px] max-w-full flex-col gap-2 rounded-lg border border-(--border-subtle) bg-(--surface-base) p-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="mr-auto text-[13px] font-semibold text-(--text-primary)">
          {which === 'variant-run' ? MANAGER_CHIP_VARIANT.title : run.title}
        </span>
        <RunManagerChip view={view} budget={budget} {...offer} />
      </div>
      {which === 'chip-closed' ? null : (
        <div className="self-end rounded-lg border border-(--border-subtle) bg-(--surface-raised) p-3 shadow-md">
          <RunManagerLimits
            key={which}
            view={view}
            budget={budget}
            {...offer}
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
 * Web, no login: /?scene=run-manager-chip&state=chip-closed|callout-open|raise-form|raise-applied|run-ended|run-ended-refused|variant-run|group-run-header|group-run-callout|group-run-raise-form|group-run-phone|group-run-ended|group-run-ended-refused
 * Native: ?view=run-manager-chip&chip=…
 */
export const MANAGER_CHIP_SCENES: Scene[] = [
  {
    id: 'run-manager-chip',
    title: 'Run: Manager chip and its limits',
    component: 'RunManagerChip · RunManagerLimits',
    group: 'Process',
    description:
      'The run page has no Run | Manager switch. The Manager chip in the run head opens its limits the way the cost chip opens its details: hover or focus shows them, a click pins them (a sheet on a phone). Once a limit is used up the chip’s dot turns the stuck colour and the callout leads with why the manager handed over (“Handed to you: its 5 questions are used up.”), then a bar per limit with the used-up one first, Cost so far and Raise limits. Raise limits turns the limits into steppers (questions by 1, turns by 5, spend by $5, time by 30m, never below the limit or what was used), with a tick box to keep them for new runs in the project, or the group for a group run’s leg. A group run’s header shows its own manager with the same chip and callout; raising there raises the group run’s limits and those of its live projects below them. Once a top-level run or a group run has ended its chip opens its limits read-only, with no Raise limits, which the host refuses; a raise refused because the run ended as it was sent keeps saying why until the run is revived. A variant run’s page shows its top-level run’s manager and limits, the ones a raise changes, and offers a raise as long as that run goes on. Apply to this run shows the new limits at once and sends only the ones that changed; a refusal puts them back with why.',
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
