import { processRunManagerView, stripRunSlotWaitParenthetical } from 'thefactory-ui/headless'
import RunManagerBar from '../../src/web/compound/process/RunManagerBar'
import type { Scene } from '../showcase/types'
import {
  MANAGER_TAB_CASES,
  MANAGER_TAB_NOW,
  managerTabCase,
  managerTabRun,
  type ManagerTabCase,
} from './managerTabFixtures'

const noop = () => {}

/**
 * The line a run shows while its manager has the stop. The run page has no
 * Run | Manager switch — the Manager chip in the head holds the limits and
 * does not carry the park headline. This draws the bar that still does, with
 * a slot wait's count and place left off.
 */
function StopLine({ which }: { which: ManagerTabCase }) {
  const run = managerTabRun(which)
  const view = processRunManagerView(run, MANAGER_TAB_NOW)
  const headline = run.park ? stripRunSlotWaitParenthetical(run.park.message) : undefined
  if (!view.status) {
    return (
      <p className="px-3 py-6 text-[12.5px] text-(--text-muted)">
        {which === 'spent'
          ? 'The stop came to you. The Manager chip holds the used-up limits.'
          : 'The run is working. The manager has not taken a stop.'}
      </p>
    )
  }
  return (
    <div className="flex w-full max-w-[720px] flex-col rounded-lg border border-(--border-subtle) bg-(--surface-base) py-1">
      <RunManagerBar status={view.status} {...(headline ? { headline } : {})} onOpenChat={noop} />
    </div>
  )
}

export const MANAGER_TAB_SCENES: Scene[] = [
  {
    id: 'run-manager-stop-line',
    title: 'Run: manager stop line',
    component: 'RunManagerBar',
    group: 'Process',
    description:
      'While the manager has the stop, the run shows this bar and the park headline. A slot wait keeps the wait and drops only the working count and the place in line. The Run | Manager switch is gone; the Manager chip in the run head is the limits, and it does not repeat this headline.',
    states: MANAGER_TAB_CASES.map((item) => ({
      id: item.id,
      title: item.label,
      description: item.note,
      render: () => <StopLine key={item.id} which={item.id} />,
    })),
    controls: [
      {
        id: 'manager',
        label: 'Manager',
        kind: 'choice',
        options: MANAGER_TAB_CASES.map(({ id, label }) => ({ id, label })),
        default: 'queued',
      },
    ],
    presets: [{ id: 'queued', name: 'Waiting for a run slot', values: { manager: 'queued' } }],
    play: (values) => <StopLine key={values.manager} which={managerTabCase(values.manager)} />,
  },
]
