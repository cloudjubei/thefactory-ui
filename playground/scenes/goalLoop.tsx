import { LoopView } from 'thefactory-ui/web'
import type { GoalLoopAnswer } from 'thefactory-tools/types'
import {
  fakeGoalLoopDiffOf,
  fakeGoalLoopScene,
  type FakeGoalLoopSceneId,
} from '../../src/fakeBackend/fixtures/goalLoops'
import { FAKE_GOAL_LOOP_NOW } from '../../src/fakeBackend/fixtures/goalLoopConstants'
import { FAKE_PROJECT_ID } from '../../src/fakeBackend/fixtures/projects'
import type { Scene, SceneState } from '../showcase/types'
import { Chip } from './deployment'
import { Acted, FixtureRefusal, OnFixtures, type FixtureRoutes, type SceneStep } from './onFixtures'

const LOOP_ROUTE = '/api/v1/projects/{projectId}/goal-loop'
const DIFF_ROUTE = 'POST /api/v1/projects/{projectId}/git/diff-summary'
const GO_ON_ROUTE = 'POST /api/v1/goal-loops/{loopId}/go-on'
const SIGN_OFF_ROUTE = 'POST /api/v1/goal-loops/{loopId}/sign-off'
const NOW = () => FAKE_GOAL_LOOP_NOW
const noop = () => {}

function Loop({
  answer,
  steps = [],
  routes = {},
}: {
  answer: () => GoalLoopAnswer
  steps?: readonly SceneStep[]
  /** What this state answers other than the sample loop does. */
  routes?: FixtureRoutes
}) {
  const diffOf: FixtureRoutes[string] = (_params, _query, body) =>
    fakeGoalLoopDiffOf(answer().loop, body as { baseRef: string; headRef: string })
  return (
    <OnFixtures routes={{ [LOOP_ROUTE]: answer, [DIFF_ROUTE]: diffOf, ...routes }}>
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

const ON_ITS_WAY = () => new Promise<never>(() => {})

const DIFF_REFUSED = () => {
  throw new FixtureRefusal(500, { error: 'The repository could not be read.' })
}

const NOT_THIS_COMMIT = () => {
  throw new FixtureRefusal(409, {
    error:
      'This is not the commit that was measured last. Read the sign-off again before you decide.',
  })
}

const NOT_WAITING = () => {
  throw new FixtureRefusal(409, { error: 'This loop is not waiting to go on.' })
}

/** Every change of the sign-off with one file whose lines the backend left out for their size. */
const TOO_LARGE: FixtureRoutes[string] = (_params, _query, body) => {
  const diff = fakeGoalLoopDiffOf(at('needs')().loop, body as { baseRef: string; headRef: string })!
  return {
    ...diff,
    insertions: diff.insertions + 9000,
    files: [
      ...diff.files,
      {
        path: 'docs/languages.json',
        status: 'M',
        additions: 9000,
        deletions: 0,
        patchSuppressed: 'size',
      },
    ],
  }
}

type PanelState = Omit<SceneState, 'render' | 'overlay'> & {
  steps: readonly SceneStep[]
  answer?: () => GoalLoopAnswer
  routes?: FixtureRoutes
}

/** A state of a panel over the page, opened as a person opens it. */
const panelState = ({
  steps,
  answer = at('needs'),
  routes = {},
  ...state
}: PanelState): SceneState => ({
  ...state,
  overlay: true,
  render: () => <Loop answer={answer} steps={steps} routes={routes} />,
})

/** The Loop tab as the accepted dashboard draws it with one loop: its page, a round and a sign-off. */
export const GOAL_LOOP_SCENES: Scene[] = [
  {
    id: 'goal-loop',
    title: 'Loop tab',
    component: 'LoopView',
    group: 'Project',
    description:
      'A project’s goal loop: what changed since the last look, its figures and its number over time, what needs the person, what it does now step by step, every round, and the goal it is held to.',
    wide: true,
    states: [
      {
        id: 'installing',
        title: 'Installing',
        description:
          'Before round 1: the container is installed, with the time it stops at the latest.',
        render: () => <Loop answer={at('installing')} />,
      },
      {
        id: 'installing-again',
        title: 'Installing, a time on record',
        description: 'A bar against the last time, and how long the reading after it took.',
        render: () => <Loop answer={at('installing-again')} />,
      },
      {
        id: 'reading',
        title: 'Reading the starting point',
        description:
          'Which run of how many, and why the chart and the list of rounds are still empty.',
        render: () => <Loop answer={at('reading')} />,
      },
      {
        id: 'reading-again',
        title: 'Reading, a time on record',
        description: 'The run at work against the last one of its kind.',
        render: () => <Loop answer={at('reading-again')} />,
      },
      {
        id: 'building',
        title: 'A round builds',
        description:
          'The turn, the agent’s own words and its tool, and how long builds took: no bar, because nobody knows how long an agent needs.',
        render: () => <Loop answer={at('building')} />,
      },
      {
        id: 'working',
        title: 'A round is measured',
        description:
          'Its steps with their times, the run at work against the last one, its cost, and the way to its process.',
        render: () => <Loop answer={at('working')} />,
      },
      {
        id: 'machine',
        title: 'A round waits its turn',
        description:
          'Other heavy work goes first on this machine: since when, and how many are before it. Its cost holds an estimate.',
        render: () => <Loop answer={at('machine')} />,
      },
      {
        id: 'agent-away',
        title: 'The next agent works',
        description:
          'The first agent of the list is at its limit, so the round goes to the second one.',
        render: () => <Loop answer={at('agent-away')} />,
      },
      {
        id: 'limit',
        title: 'At the agent’s limit',
        description:
          'The round went void, and the loop goes on by itself at the moment the plan named: nothing is asked.',
        render: () => <Loop answer={at('limit')} />,
      },
      {
        id: 'next-try',
        title: 'At a limit with no moment named',
        description:
          'The agent did not say when it opens again: the time of the next try, and no bar.',
        render: () => <Loop answer={at('next-try')} />,
      },
      {
        id: 'no-agent',
        title: 'No agent can work',
        description: 'None comes back by itself: each one’s reason, and Go on.',
        render: () => <Loop answer={at('no-agent')} />,
      },
      {
        id: 'confirm',
        title: 'The kept rounds together',
        description: 'The kept changes are measured together, and in how long the sign-off comes.',
        render: () => <Loop answer={at('confirm')} />,
      },
      {
        id: 'bring-in',
        title: 'Bringing in',
        description: 'What was approved is brought into the project.',
        render: () => <Loop answer={at('bring-in')} />,
      },
      {
        id: 'stop-asked',
        title: 'Stop asks first',
        description: 'Stop pressed: the question under the header, before anything ends.',
        render: () => <Loop answer={at('working')} steps={[{ press: 'Stop the loop' }]} />,
      },
      {
        id: 'between',
        title: 'Between two pieces of work',
        description: 'For a moment nothing is at work, and nothing is asked.',
        render: () => <Loop answer={at('between')} />,
      },
      {
        id: 'needs',
        title: 'Needs you',
        description:
          'A batch waits for the sign-off: since when, Review beside the chart, and nothing runs until the answer.',
        render: () => <Loop answer={at('needs')} />,
      },
      {
        id: 'not-brought-in',
        title: 'Nothing was brought in',
        description:
          'An approval met the person’s own uncommitted work: it waits again, and says which files.',
        render: () => <Loop answer={at('not-brought-in')} />,
      },
      {
        id: 'host-fault',
        title: 'Could not run',
        description:
          'Something of the host stopped it twice: why, that nothing is lost, and Go on.',
        render: () => <Loop answer={at('host-fault')} />,
      },
      {
        id: 'not-started',
        title: 'Could not run, no round to save',
        description: 'Its agent did not start, twice: nothing kept is lost, and Go on tries again.',
        render: () => <Loop answer={at('not-started')} />,
      },
      {
        id: 'checkout-behind',
        title: 'Brought in, but not into the checkout',
        description:
          'An approved change is in the project, and the person’s checkout did not follow whole: what to put right, and Go on.',
        render: () => <Loop answer={at('checkout-behind')} />,
      },
      {
        id: 'action-refused',
        title: 'An action refused',
        description:
          'The loop is as it was, and the reason stands in the header, in sight wherever the page is scrolled to.',
        render: () => (
          <Loop
            answer={at('host-fault')}
            steps={[{ press: 'Go on' }]}
            routes={{ [GO_ON_ROUTE]: NOT_WAITING }}
          />
        ),
      },
      {
        id: 'not-confirmed',
        title: 'Project changed',
        description: 'The kept changes no longer hold: what fails now, and Go on without them.',
        render: () => <Loop answer={at('not-confirmed')} />,
      },
      {
        id: 'budget',
        title: 'Budget spent',
        description: 'Not enough for another round: add to the budget and it goes on.',
        render: () => <Loop answer={at('budget')} />,
      },
      {
        id: 'reached',
        title: 'Target reached',
        description: 'Stopped by itself with everything signed off, and the way to a new loop.',
        render: () => <Loop answer={at('reached')} />,
      },
      {
        id: 'new-loop',
        title: 'A new loop after a reached target',
        description: 'New loop pressed: the start, and Back to the loop that reached its target.',
        render: () => <Loop answer={at('reached')} steps={[{ press: 'New loop' }]} />,
      },
      {
        id: 'stopped',
        title: 'Stopped',
        description:
          'Stopped by the person: Start again stands where Stop was, with New loop beside it.',
        render: () => <Loop answer={at('stopped')} />,
      },
      {
        id: 'ended',
        title: 'Ended without a keep',
        description:
          'The loop stopped by its own limit, which “Working now” names. Start again or a new loop.',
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
        description:
          'The backend did not answer: its reason and Try again, and no start card in its place.',
        render: () => <Loop answer={NOT_READ} />,
      },
    ],
  },
  {
    id: 'goal-loop-round',
    title: 'Loop tab: a round',
    component: 'LoopView',
    group: 'Project',
    description:
      'One ended round, opened from the list, the chart or “Since your last look”: its number and why, its steps, what to look at first, its tests, the reviewer’s words and its change.',
    wide: true,
    states: [
      panelState({
        id: 'kept',
        title: 'Kept',
        description: 'What it repaired, and that it still waits for the sign-off.',
        steps: [{ press: 'Add links for functions' }],
      }),
      panelState({
        id: 'change-open',
        title: 'Its change opened',
        description: 'The files, then the lines of each.',
        steps: [{ press: 'Add links for functions' }, { press: '3 files' }],
      }),
      panelState({
        id: 'dropped',
        title: 'Dropped',
        description: 'It repaired some tests and broke others: both are named.',
        steps: [{ press: 'Treat every string' }],
      }),
      panelState({
        id: 'not-built',
        title: 'Not built',
        description: 'It ended before it was measured: the steps it never reached, and no tests.',
        steps: [{ press: 'Show all' }, { press: 'Parse decorators' }],
      }),
      panelState({
        id: 'path',
        title: 'A path it may not change',
        description: 'Taken off before its review: Measure was never reached.',
        steps: [{ press: 'Accept symbol names' }],
      }),
      panelState({
        id: 'void',
        title: 'Void',
        description: 'Its measurement failed, so nothing was decided on it.',
        steps: [{ press: 'Read JSON imports' }],
      }),
    ],
  },
  {
    id: 'goal-loop-sign-off',
    title: 'Loop tab: the sign-off',
    component: 'LoopView',
    group: 'Project',
    description:
      'What the loop kept, opened wide: what was measured, what to look at first, each kept round beside its change, the one change an approval brings in, and what the result does not prove. Approve is off until every change has been read.',
    wide: true,
    states: [
      panelState({
        id: 'open',
        title: 'Ready to decide',
        description: 'The last kept round is open beside the list.',
        steps: [{ press: 'Review' }],
      }),
      panelState({
        id: 'one-change',
        title: 'The one change',
        description: 'The change of the commit that an approval brings in.',
        steps: [{ press: 'Review' }, { press: 'The one change you approve' }],
      }),
      panelState({
        id: 'reading',
        title: 'Reading the changes',
        description: 'Approve is off until they have all been read; Reject is not.',
        steps: [{ press: 'Review' }],
        routes: { [DIFF_ROUTE]: ON_ITS_WAY },
      }),
      panelState({
        id: 'change-not-read',
        title: 'A change could not be read',
        description: 'Why, and the way to read it again; Approve stays off.',
        steps: [{ press: 'Review' }],
        routes: { [DIFF_ROUTE]: DIFF_REFUSED },
      }),
      panelState({
        id: 'too-large',
        title: 'A file too large to show',
        description: 'Approve works, and beside it stands which file was not shown.',
        steps: [{ press: 'Review' }],
        routes: { [DIFF_ROUTE]: TOO_LARGE },
      }),
      panelState({
        id: 'reject',
        title: 'Reject asks why',
        description: 'The answer goes to the next rounds.',
        steps: [{ press: 'Review' }, { press: 'Reject' }],
      }),
      panelState({
        id: 'pasted-answer',
        title: 'A pasted answer',
        description: 'A change that answers for the tests by name is listed before anything else.',
        steps: [{ press: 'Review' }],
        answer: at('needs-pasted'),
      }),
      panelState({
        id: 'not-brought-in',
        title: 'Nothing was brought in',
        description: 'The host’s own reason, above everything else.',
        steps: [{ press: 'Review' }],
        answer: at('not-brought-in'),
      }),
      panelState({
        id: 'approved',
        title: 'Approved, on its way',
        description: 'The panel is closed and the loop works on before the backend has answered.',
        steps: [{ press: 'Review' }, { press: 'Approve' }],
        routes: { [SIGN_OFF_ROUTE]: ON_ITS_WAY },
      }),
      panelState({
        id: 'approval-refused',
        title: 'Approval refused',
        description: 'The sign-off waits again, with the backend’s reason in the header.',
        steps: [{ press: 'Review' }, { press: 'Approve' }],
        routes: { [SIGN_OFF_ROUTE]: NOT_THIS_COMMIT },
      }),
    ],
  },
]
