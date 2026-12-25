import RunManagerBar from '../../src/web/compound/process/RunManagerBar'
import { RunManagerChip } from '../../src/web/compound/process/RunManagerChip'
import type { Scene } from '../showcase/types'
import {
  MANAGER_WAIT_CASES,
  managerWaitAge,
  managerWaitBudget,
  managerWaitCase,
  managerWaitReading,
  managerWaitRun,
  managerWaitView,
  type ManagerWaitAge,
  type ManagerWaitCase,
  type ManagerWaitReading,
} from './managerWaitsFixtures'

function Waiting({
  which,
  reading = 'read',
  age = 'hours',
}: {
  which: ManagerWaitCase
  reading?: ManagerWaitReading
  age?: ManagerWaitAge
}) {
  const view = managerWaitView(which, reading, age)
  const run = managerWaitRun(which, reading)
  return (
    <div className="flex w-[640px] max-w-full flex-col rounded-md border border-(--border-subtle) bg-(--surface-base) pb-3">
      <div className="flex items-center gap-2 px-3 pt-2">
        <span className="mr-auto text-[13px] font-semibold text-(--text-primary)">{run.title}</span>
        <RunManagerChip view={view} budget={managerWaitBudget(which)} />
      </div>
      {view.status ? (
        <RunManagerBar
          status={view.status}
          {...(view.waits ? { waits: view.waits } : {})}
          {...(run.park ? { headline: run.park.message } : {})}
        />
      ) : null}
    </div>
  )
}

export const MANAGER_WAIT_SCENES: Scene[] = [
  {
    id: 'manager-condition-wait',
    title: 'Waiting on a condition',
    component: 'RunManagerBar · RunManagerWaits · processManagerWaitRows',
    group: 'Process',
    description:
      'The run’s manager holds a stop until a condition holds — the machine’s load under a bar, the sandbox ready, the project’s check line free, a branch merged — or until a prerequisite story is delivered, then resumes the run itself. The bar says what it holds until; “Waiting on” lists the wait with its newest reading, how long it has waited, how the run goes on and why. There is no time limit: a wait ends only once it holds or the stop is answered. A condition that cannot be read now shows muted with “still waiting”, never as met.',
    states: [
      ...MANAGER_WAIT_CASES.map((item) => ({
        id: item.id,
        title: item.label,
        description: item.note,
        render: () => <Waiting which={item.id} />,
      })),
      {
        id: 'unread',
        title: 'Cannot be read now',
        description:
          'Docker does not answer the sandbox probe: the reading is muted with “still waiting” — it never counts as ready.',
        render: () => <Waiting which="sandbox" reading="unread" />,
      },
      {
        id: 'story-unread',
        title: 'Prerequisite cannot be read now',
        description: 'The story cannot be read: muted, still waiting, never taken as merged.',
        render: () => <Waiting which="story" reading="unread" />,
      },
      {
        id: 'two-days',
        title: 'Two days on',
        description: 'Still waiting after 48 hours on a busy machine: nothing expires.',
        render: () => <Waiting which="load" age="two-days" />,
      },
    ],
    controls: [
      {
        id: 'case',
        label: 'Waits on',
        kind: 'choice',
        options: MANAGER_WAIT_CASES.map(({ id, label }) => ({ id, label })),
        default: 'load',
      },
      {
        id: 'reading',
        label: 'Reading',
        kind: 'choice',
        options: [
          { id: 'read', label: 'Read' },
          { id: 'unread', label: 'Cannot be read' },
        ],
        default: 'read',
      },
      {
        id: 'age',
        label: 'Waited',
        kind: 'choice',
        options: [
          { id: 'minutes', label: 'Minutes' },
          { id: 'hours', label: 'Hours' },
          { id: 'two-days', label: 'Two days' },
        ],
        default: 'hours',
      },
    ],
    play: (values) => (
      <Waiting
        which={managerWaitCase(values.case)}
        reading={managerWaitReading(values.reading)}
        age={managerWaitAge(values.age)}
      />
    ),
  },
]
