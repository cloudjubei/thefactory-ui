import { LoopView } from 'thefactory-ui/web'
import { CliConfigsProvider } from 'thefactory-ui/headless'
import type { GoalLoopAnswer } from 'thefactory-tools/types'
import {
  fakeGoalLoopDiffOf,
  fakeGoalLoopScene,
  type FakeGoalLoopSceneId,
} from '../../src/fakeBackend/fixtures/goalLoops'
import { FAKE_GOAL_LOOP_NOW } from '../../src/fakeBackend/fixtures/goalLoopConstants'
import { FAKE_PROJECT_ID } from '../../src/fakeBackend/fixtures/projects'
import type { Scene, SceneState } from '../showcase/types'
import { ModelChip } from '../../src/web/compound/ModelChip'
import {
  AGY,
  CODEX,
  CODEX_MINI,
  CURSOR,
  GOAL_AGENT_CLI_ROUTES,
  goalAgentChipProps,
  LIMIT_USED,
  NO_LIST_PRICE,
  ON_ONE_LOGIN,
} from './goalAgentFixtures'
import { Acted, FixtureRefusal, OnFixtures, type FixtureRoutes, type SceneStep } from './onFixtures'

const LOOP_ROUTE = '/api/v1/projects/{projectId}/goal-loop'
const DIFF_ROUTE = 'POST /api/v1/projects/{projectId}/git/diff-summary'
const GO_ON_ROUTE = 'POST /api/v1/goal-loops/{loopId}/go-on'
const SIGN_OFF_ROUTE = 'POST /api/v1/goal-loops/{loopId}/sign-off'
const BUDGET_ROUTE = 'POST /api/v1/goal-loops/{loopId}/budget'
const AGENTS_ROUTE = 'POST /api/v1/goal-loops/{loopId}/agents'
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
    <OnFixtures
      routes={{ [LOOP_ROUTE]: answer, [DIFF_ROUTE]: diffOf, ...GOAL_AGENT_CLI_ROUTES, ...routes }}
    >
      <CliConfigsProvider>
        <Acted steps={steps}>
          <LoopView
            projectId={FAKE_PROJECT_ID}
            now={NOW}
            renderModelChip={(slot) => (
              <span data-testid="app-model-chip" className="inline-flex max-w-full *:min-w-0">
                <ModelChip {...goalAgentChipProps(slot)} />
              </span>
            )}
            onOpenRun={noop}
            onAsk={noop}
          />
        </Acted>
      </CliConfigsProvider>
    </OnFixtures>
  )
}

const at = (scene: FakeGoalLoopSceneId) => () =>
  fakeGoalLoopScene(scene, { now: FAKE_GOAL_LOOP_NOW })

const NOT_READ = () => {
  throw new FixtureRefusal(503, { error: 'The backend is starting.' })
}

const CHANGE: SceneStep = { press: 'Change' }
const more = (name: string): SceneStep => ({ press: `More for ${name}` })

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
        id: 'repairing',
        title: 'A round repairs another',
        description:
          'The round before repaired more tests than it broke: this one goes on from its work, and says so beside its name.',
        render: () => <Loop answer={at('repairing')} />,
      },
      {
        id: 'repaired',
        title: 'A round repaired another',
        description:
          'The list has the round that was dropped and, above it, the one that put it right and was kept.',
        render: () => <Loop answer={at('repaired')} />,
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
        id: 'handed-on',
        title: 'Another agent goes on',
        description:
          'The first agent came to its limit in the middle of the round: the next one goes on with it, and both are named.',
        render: () => <Loop answer={at('handed-on')} />,
      },
      {
        id: 'limit',
        title: 'At the agent’s limit',
        description:
          'The round is paused at its step, and goes on by itself at the moment the plan named: nothing is asked.',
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
        description:
          'None comes back by itself: each one’s reason, where the round is paused, and Go on.',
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
        id: 'needs-paused',
        title: 'Needs you, beside a paused round',
        description:
          'The budget was used up in the middle of a round: what was kept is signed off meanwhile, and the round goes on after it.',
        render: () => <Loop answer={at('needs-paused')} />,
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
          'Something of the host stopped it twice: why, where its round is paused, and Go on.',
        render: () => <Loop answer={at('host-fault')} />,
      },
      {
        id: 'not-started',
        title: 'Could not run, its agent did not start',
        description: 'Twice: the round is paused at its first step, and Go on tries again.',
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
        description:
          'The round is paused, never dropped: where it stopped, and that it goes on from there once budget is added. The list and the chart show it as paused.',
        render: () => <Loop answer={at('budget')} />,
      },
      {
        id: 'budget-added',
        title: 'Budget added',
        description:
          'The same round is at work again at the same step, before the backend answers.',
        render: () => (
          <Loop
            answer={at('budget')}
            steps={[{ press: 'Add $250' }]}
            routes={{ [BUDGET_ROUTE]: ON_ITS_WAY }}
          />
        ),
      },
      {
        id: 'budget-between',
        title: 'Budget spent between rounds',
        description: 'No round is under way: the next one starts once budget is added.',
        render: () => <Loop answer={at('budget-between')} />,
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
          'Stopped by the person: the round is paused where it stood. Start again stands where Stop was, with New loop beside it.',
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
      'One round that ended or is paused, opened from the list, the chart or “Since your last look”: its number and why, its steps, what to look at first, its tests, the reviewer’s words and its change.',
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
      panelState({
        id: 'paused',
        title: 'Paused',
        description: 'Why it stands still, its work so far, and from which step it goes on.',
        steps: [{ press: 'Follow callbacks stored' }],
        answer: at('budget'),
      }),
      panelState({
        id: 'several-agents',
        title: 'Several agents worked on it',
        description: 'Each one with what it used.',
        steps: [{ press: 'Follow dynamic imports' }],
        answer: at('handed-on'),
      }),
      panelState({
        id: 'repairs',
        title: 'It repairs another round',
        description: 'Which one is said beside its time, and opens from there.',
        steps: [{ press: 'Link a callback only' }],
        answer: at('repaired'),
      }),
      panelState({
        id: 'repaired-by',
        title: 'Another round repairs it',
        description: 'It was taken off, and the round that goes on from its work is named.',
        steps: [{ press: 'Follow callbacks stored' }],
        answer: at('repaired'),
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
        id: 'beside-paused',
        title: 'Beside a paused round',
        description: 'What either answer means for the round that was built on these changes.',
        steps: [{ press: 'Review' }],
        answer: at('needs-paused'),
      }),
      panelState({
        id: 'reject-beside-paused',
        title: 'Reject beside a paused round',
        description: 'It says that the paused round ends too, before the reason is picked.',
        steps: [{ press: 'Review' }, { press: 'Reject' }],
        answer: at('needs-paused'),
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
  {
    id: 'goal-loop-agents',
    title: 'Loop tab: its agents',
    component: 'LoopView',
    group: 'Project',
    description:
      'Who works on the loop, in which order: one line in the header, and the list it opens. Each round goes to the first that can work. The start of a loop shows the same list.',
    wide: true,
    states: [
      {
        id: 'line',
        title: 'The line in the header',
        description: 'The order, who works, who is away until when, and what is used of a limit.',
        render: () => <Loop answer={at('agents')} />,
      },
      panelState({
        id: 'list',
        title: 'The list',
        description:
          'Each agent with how it stands and what it did in the loop: its time, its cost, its rounds and attempts. The time and the cost open where they went.',
        steps: [CHANGE],
        answer: at('agents'),
      }),
      panelState({
        id: 'begun',
        title: 'A loop that has only begun',
        description:
          'One agent gave up after a few cents, the next is at work and its time goes on, and one was not used yet.',
        steps: [CHANGE],
        answer: at('agents-begun'),
      }),
      panelState({
        id: 'one',
        title: 'One agent',
        description: 'What happens when it cannot work, and the way to add another.',
        steps: [CHANGE],
        answer: at('building'),
      }),
      panelState({
        id: 'menu',
        title: 'The menu of an agent that is away',
        description: 'Try again is an act of its own: it counts at once, on the saved list.',
        steps: [CHANGE, more(AGY)],
        answer: at('agents'),
      }),
      panelState({
        id: 'chooser',
        title: 'Another model',
        description:
          'The app’s own launch chooser, with the login where there are several. It says from which round a pick counts.',
        steps: [CHANGE, { press: 'Codex · GPT-5.3 Codex' }],
        answer: at('agents'),
      }),
      panelState({
        id: 'changed',
        title: 'Order changed',
        description:
          'Not saved yet: from which round it counts, and that the round under way keeps its agent. An agent that is away stays away.',
        steps: [CHANGE, more(CURSOR), { press: 'Move up' }, more(CURSOR), { press: 'Move up' }],
        answer: at('agents'),
      }),
      panelState({
        id: 'saved',
        title: 'Saved',
        description: 'Shown at once, before the backend has answered.',
        steps: [CHANGE, more(CURSOR), { press: 'Move up' }, { press: 'Save' }],
        answer: at('agents'),
        routes: { [AGENTS_ROUTE]: ON_ITS_WAY },
      }),
      panelState({
        id: 'unsaved-line',
        title: 'Closed with changes',
        description: 'They are kept, and the header says that they are not saved.',
        steps: [CHANGE, more(CURSOR), { press: 'Move up' }, { press: 'Close' }],
        answer: at('agents'),
      }),
      panelState({
        id: 'refused',
        title: 'A save refused',
        description: 'The reason stands at the agent it is about, and nothing typed is lost.',
        steps: [CHANGE, more(CODEX), { press: 'Move up' }, { press: 'Save' }],
        answer: at('agents'),
        routes: { [AGENTS_ROUTE]: NO_LIST_PRICE },
      }),
      panelState({
        id: 'limit',
        title: 'A spending limit',
        description: 'Typed in the agent’s own row. Any amount above nothing is one.',
        steps: [
          CHANGE,
          { press: `Spending limit of ${CODEX}` },
          { fill: 'Spending limit in dollars', value: '30' },
        ],
        answer: at('agents'),
      }),
      panelState({
        id: 'turns',
        title: 'Turns per step',
        description: 'Typed in the agent’s own row.',
        steps: [CHANGE, more(CODEX), { press: 'Turns per step' }],
        answer: at('agents'),
      }),
      panelState({
        id: 'limit-missing',
        title: 'Two on one login',
        description:
          'A limit counts every round on a login: the other agent there needs one too, and gets it with one press.',
        steps: [CHANGE, more(CODEX_MINI), { press: 'Spending limit' }, { press: 'No limit' }],
        answer: ON_ONE_LOGIN,
      }),
      panelState({
        id: 'limit-used',
        title: 'A limit used up',
        description: 'Nothing of it is left, so the next agent takes over.',
        steps: [CHANGE],
        answer: LIMIT_USED,
      }),
      panelState({
        id: 'for-paused',
        title: 'Changed for a paused round',
        description: 'The list counts for that round already, and says who goes on with it.',
        steps: [CHANGE, more(CURSOR), { press: 'Move up' }],
        answer: at('agents-away'),
      }),
      panelState({
        id: 'all-away',
        title: 'All of them away',
        description: 'A plan that opens again, a sign-in that is lost, a next try.',
        steps: [CHANGE],
        answer: at('agents-away'),
      }),
      panelState({
        id: 'ended',
        title: 'A loop that was stopped',
        description: 'The list counts once the loop is started again.',
        steps: [CHANGE, { press: 'Add agent' }],
        answer: at('stopped'),
      }),
      {
        id: 'start-several',
        title: 'A start on three agents',
        description: 'The same list in the start: limits, and no word of who works.',
        render: () => (
          <Loop
            answer={at('none')}
            steps={[
              { press: 'Add agent' },
              { press: 'Add agent' },
              { press: 'Spending limit of Cursor' },
              { fill: 'Spending limit in dollars', value: '100' },
              { press: 'Set' },
              { fill: 'Budget (required)', value: '500' },
            ]}
          />
        ),
      },
    ],
  },
]
