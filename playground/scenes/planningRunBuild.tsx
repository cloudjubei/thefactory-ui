import { planningRunBuildOf } from 'thefactory-ui/headless'
import PlanApprovedLine from '../../src/web/compound/process/PlanApprovedLine'
import type { Scene } from '../showcase/types'
import { PLANNING_RUN, PLANNING_RUN_BUILDING, PLANNING_RUN_BUILT } from './planningRunBuildFixtures'

const noop = () => {}

function Line({ runs }: { runs: Parameters<typeof planningRunBuildOf>[0] }) {
  const view = planningRunBuildOf(runs, PLANNING_RUN)
  return (
    <div className="max-w-[760px] bg-(--surface-base) p-4">
      {view ? <PlanApprovedLine view={view} onOpenRun={noop} /> : null}
    </div>
  )
}

export const PLANNING_RUN_BUILD_SCENES: Scene[] = [
  {
    id: 'planning-run-build',
    title: 'A planning run links to the run building its plan',
    component: 'PlanningRunBuild · PlanApprovedLine',
    group: 'Process',
    description:
      'Approving a plan starts the build as a new run, and the planning run itself ends. Its page then says where the plan is being built — “Plan approved · building in “<run>””, who approved it and when — with Open to go there. It never moves the person there by itself, and has no Dismiss: it is the way to the build. A planning run with no build yet shows nothing new.',
    states: [
      {
        id: 'building',
        title: 'The build is going',
        description:
          '“Plan approved · building in “Dark mode across the app”” with “by you” and when, and Open on the right.',
        render: () => <Line runs={PLANNING_RUN_BUILDING} />,
      },
      {
        id: 'built',
        title: 'The build has finished',
        description: 'The same line once the build succeeded: it still leads there.',
        render: () => <Line runs={PLANNING_RUN_BUILT} />,
      },
    ],
  },
]
