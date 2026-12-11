import { useState } from 'react'
import {
  PROCESS_MANAGER_TAB_COPY,
  RUN_PAGE_TABS,
  processManagerBudgetView,
  processRunManagerView,
  type RunPageTab,
} from 'thefactory-ui/headless'
import { ManagerTab, SegmentedControl } from 'thefactory-ui/web'
import type { Scene } from '../showcase/types'
import {
  MANAGER_TAB_CASES,
  MANAGER_TAB_NOW,
  managerTabCase,
  managerTabRun,
  type ManagerTabCase,
} from './managerTabFixtures'

const noop = () => {}

/** The run page's tabs over the Manager tab, read off a fixed run. */
function Tabbed({ which }: { which: ManagerTabCase }) {
  const [tab, setTab] = useState<RunPageTab>('manager')
  const run = managerTabRun(which)
  return (
    <div className="flex w-full max-w-[720px] flex-col rounded-lg border border-(--border-subtle) bg-(--surface-base) py-1">
      <div className="mx-3 mt-2">
        <SegmentedControl
          size="sm"
          ariaLabel={PROCESS_MANAGER_TAB_COPY.tabs}
          options={RUN_PAGE_TABS.map(({ value, label }) => ({ value, label }))}
          value={tab}
          onChange={(value) => setTab(value as RunPageTab)}
          className="w-fit"
        />
      </div>
      {tab === 'manager' ? (
        <ManagerTab
          view={processRunManagerView(run, MANAGER_TAB_NOW)}
          budget={processManagerBudgetView(run)}
          {...(run.park ? { headline: run.park.message } : {})}
          onOpenChat={noop}
        />
      ) : (
        <p className="px-3 py-6 text-[12.5px] text-(--text-muted)">
          The run’s steps, as the Run tab shows them.
        </p>
      )}
    </div>
  )
}

export const MANAGER_TAB_SCENES: Scene[] = [
  {
    id: 'run-manager-tab',
    title: 'Run: Manager tab',
    component: 'ManagerTab · ProcessPipeline (Run | Manager)',
    group: 'Process',
    description:
      'A top-level run’s page has two tabs, Run and Manager. Manager shows the manager its launch froze (“Manager · model”, how far it goes and its limits), what it is doing on the stop, a bar per limit with what it used against it, what its turns cost so far, and its conversation — the run’s own chat, embedded where the app can, else a button to open it. Once a limit is used up the tab says every stop now comes to you. Everything is read live off the run.',
    states: MANAGER_TAB_CASES.map((item) => ({
      id: item.id,
      title: item.label,
      description: item.note,
      render: () => <Tabbed key={item.id} which={item.id} />,
    })),
    controls: [
      {
        id: 'manager',
        label: 'Manager',
        kind: 'choice',
        options: MANAGER_TAB_CASES.map(({ id, label }) => ({ id, label })),
        default: 'idle',
      },
    ],
    presets: [{ id: 'spent', name: 'Budget used up', values: { manager: 'spent' } }],
    play: (values) => <Tabbed key={values.manager} which={managerTabCase(values.manager)} />,
  },
]
