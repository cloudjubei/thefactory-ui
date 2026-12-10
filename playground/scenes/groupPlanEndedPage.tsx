import { useMemo, type ReactNode } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { FilesProvider, type GroupStoryView } from 'thefactory-ui/headless'
import { GroupStoryPage } from 'thefactory-ui/web'
import type { Scene } from '../showcase/types'
import {
  endedPlanRoutes,
  endedPlanStory,
  NEW_RUN_STORY,
  type EndedPlanHost,
} from './groupPlanEndedRoutes'
import { OnFixtures } from './onFixtures'

const noop = () => {}
const asyncNoop = async () => {}

function Page({ host, story }: { host: EndedPlanHost; story?: GroupStoryView }) {
  const routes = useMemo(() => endedPlanRoutes(host), [host])
  const shown = useMemo(() => story ?? endedPlanStory(host), [host, story])
  return (
    <Frame>
      <OnFixtures routes={routes}>
        <FilesProvider>
          <MemoryRouter>
            <GroupStoryPage
              story={shown}
              onRun={noop}
              onOpenRun={noop}
              onOpenLegRun={noop}
              onEdit={noop}
              onDelete={asyncNoop}
              onOpenPartStory={noop}
            />
          </MemoryRouter>
        </FilesProvider>
      </OnFixtures>
    </Frame>
  )
}

function Frame({ children }: { children: ReactNode }) {
  return <div style={{ maxWidth: 1100 }}>{children}</div>
}

export const GROUP_PLAN_ENDED_PAGE_SCENES: Scene[] = [
  {
    id: 'group-plan-ended-page',
    title: 'Group story: a plan that ended, closed for good',
    component: 'GroupStoryPage · GroupPlanGate · GroupPlanGatePanel',
    group: 'Process',
    description:
      'The group story page on the fake backend, its latest run’s plan rejected: the plan stays, each story still opening its planning run, with an x that closes it for good. The x hides the plan and its box at once, then keeps the dismissal on the group run; the page reads it back after a reload, on every device. Refused, the plan comes back. A new run of the same group story shows its own plan.',
    states: [
      {
        id: 'ended',
        title: 'Rejected, with the x',
        description:
          'Plan rejected: every story stays as it was — the box the group story keeps, with Open the group run and the x beside it.',
        render: () => <Page host="keeps" />,
      },
      {
        id: 'refused',
        title: 'The host refuses the x',
        description: 'Press the x: the plan goes at once, then comes back when the host refuses.',
        render: () => <Page host="refuses" />,
      },
      {
        id: 'dismissed',
        title: 'After a reload, dismissed',
        description:
          'The dismissal is kept on the group run: the page no longer shows the plan, nor its box.',
        render: () => <Page host="kept" />,
      },
      {
        id: 'new-run',
        title: 'A new run of the same group story',
        description:
          'The old plan stays dismissed; the new run’s stories are planned again and its own plan shows, with no x while it is decided.',
        render: () => <Page host="kept" story={NEW_RUN_STORY} />,
      },
    ],
  },
]
