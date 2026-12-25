import { LoopView } from 'thefactory-ui/web'
import type { GoalLoopAnswer } from 'thefactory-tools/types'
import {
  fakeGoalLoopScene,
  type FakeGoalLoopSceneId,
} from '../../src/fakeBackend/fixtures/goalLoops'
import { FAKE_GOAL_LOOP_NOW } from '../../src/fakeBackend/fixtures/goalLoopConstants'
import { FAKE_PROJECT_ID } from '../../src/fakeBackend/fixtures/projects'
import type { Scene } from '../showcase/types'
import { Chip } from './deployment'
import { Acted, FixtureRefusal, OnFixtures, type SceneStep } from './onFixtures'

const LOOP_ROUTE = '/api/v1/projects/{projectId}/goal-loop'
const NOW = () => FAKE_GOAL_LOOP_NOW
const noop = () => {}

function Loop({
  answer,
  steps = [],
}: {
  answer: () => GoalLoopAnswer
  steps?: readonly SceneStep[]
}) {
  return (
    <OnFixtures routes={{ [LOOP_ROUTE]: answer }}>
      <Acted steps={steps}>
        <LoopView
          projectId={FAKE_PROJECT_ID}
          now={NOW}
          renderModelChip={() => <Chip />}
          onOpenRun={noop}
          onAsk={noop}
        />
      </Acted>
    </OnFixtures>
  )
}

const at = (scene: FakeGoalLoopSceneId) => () =>
  fakeGoalLoopScene(scene, { now: FAKE_GOAL_LOOP_NOW })

const NOT_READ = () => {
  throw new FixtureRefusal(503, { error: 'The backend is starting.' })
}

/** The Loop tab's main page, as the accepted dashboard draws it with one loop. */
export const GOAL_LOOP_SCENES: Scene[] = [
  {
    id: 'goal-loop',
    title: 'Loop tab',
    component: 'LoopView',
    group: 'Project',
    description:
      'A project’s goal loop: what changed since the last look, its figures and its number over time, what needs the person, the round at work, every round, and the goal it is held to.',
    wide: true,
    states: [
      {
        id: 'working',
        title: 'Working',
        description: 'A round at work: its step, its time and cost, and the way to its process.',
        render: () => <Loop answer={at('working')} />,
      },
      {
        id: 'stop-asked',
        title: 'Stop asks first',
        description: 'Stop pressed: the question under the header, before anything ends.',
        render: () => <Loop answer={at('working')} steps={[{ press: 'Stop the loop' }]} />,
      },
      {
        id: 'needs',
        title: 'Needs you',
        description:
          'A batch waits for the sign-off: Review beside the chart, and nothing at work.',
        render: () => <Loop answer={at('needs')} />,
      },
      {
        id: 'stopped',
        title: 'Stopped',
        description: 'Stopped by the person: Start again stands where Stop was.',
        render: () => <Loop answer={at('stopped')} />,
      },
      {
        id: 'ended',
        title: 'Ended without a keep',
        description: 'The loop stopped by its own limit, which “Working now” names.',
        render: () => <Loop answer={at('ended')} />,
      },
      {
        id: 'only-kept',
        title: 'Only kept rounds',
        description: 'The list switched to Kept.',
        render: () => <Loop answer={at('working')} steps={[{ press: 'Kept' }]} />,
      },
      {
        id: 'start',
        title: 'No loop yet',
        description:
          'The start: an approved goal, the agent, and a budget it does not start without.',
        render: () => <Loop answer={at('none')} />,
      },
      {
        id: 'start-ready',
        title: 'Ready to start',
        description: 'A budget typed in: Start loop is on.',
        render: () => (
          <Loop answer={at('none')} steps={[{ fill: 'Budget (required)', value: '250' }]} />
        ),
      },
      {
        id: 'no-goal',
        title: 'No approved goal',
        description: 'Nothing to start until a goal is approved.',
        render: () => <Loop answer={() => ({ projectId: FAKE_PROJECT_ID, goals: [] })} />,
      },
      {
        id: 'not-read',
        title: 'Could not be read',
        description: 'The backend did not answer: its reason, and no start card in its place.',
        render: () => <Loop answer={NOT_READ} />,
      },
    ],
  },
]
