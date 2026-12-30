import type { GoalLoopAnswer } from 'thefactory-tools/types'
import { Dimensions, View } from 'react-native'
import type { RunModel } from 'thefactory-ui/headless'
import {
  fakeGoalLoopDiffOf,
  fakeGoalLoopScene,
  type FakeGoalLoopSceneId,
} from '../../src/fakeBackend/fixtures/goalLoops'
import { FAKE_GOAL_LOOP_NOW } from '../../src/fakeBackend/fixtures/goalLoopConstants'
import { fakeProcessRunsMatching } from '../../src/fakeBackend/fixtures/processRuns'
import { FAKE_PROJECT_ID } from '../../src/fakeBackend/fixtures/projects'
import RunModelChip from '../../src/native/compound/chat/signoff/RunModelChip'
import ProcessPipeline from '../../src/native/compound/process/ProcessPipeline'
import { OverlayProvider } from '../../src/native/primitives/Overlay'
import LoopView from '../../src/native/screens/LoopView'
import ProcessRunsView from '../../src/native/screens/ProcessRunsView'
import { GOAL_ROUND_RUN } from '../scenes/goalRoundFixtures'
import {
  Acted,
  FixtureRefusal,
  OnFixtures,
  type FixtureRoutes,
  type SceneStep,
} from '../scenes/onFixtures'
import type { NativeView } from './views'

const LOOP_ROUTE = '/api/v1/projects/{projectId}/goal-loop'
const DIFF_ROUTE = 'POST /api/v1/projects/{projectId}/git/diff-summary'
const GO_ON_ROUTE = 'POST /api/v1/goal-loops/{loopId}/go-on'
const SIGN_OFF_ROUTE = 'POST /api/v1/goal-loops/{loopId}/sign-off'
const NOW = () => FAKE_GOAL_LOOP_NOW
const noop = () => {}
const MODEL: RunModel = { tool: undefined, tag: 'API', model: 'Opus 5.5', effort: undefined }

/** One state of the web scene of the same id, on a phone. */
export type GoalLoopNativeState = {
  answer: () => GoalLoopAnswer
  steps?: readonly SceneStep[]
  /** What this state answers other than the sample loop does. */
  routes?: FixtureRoutes
}

const at = (scene: FakeGoalLoopSceneId) => () =>
  fakeGoalLoopScene(scene, { now: FAKE_GOAL_LOOP_NOW })

const refused = (status: number, error: string) => () => {
  throw new FixtureRefusal(status, { error })
}

const ON_ITS_WAY = () => new Promise<never>(() => {})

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

const REVIEW: SceneStep = { press: 'Review' }

/** The states of the web scenes `goal-loop`, `goal-loop-round` and `goal-loop-sign-off`, by scene and id. */
export const GOAL_LOOP_NATIVE_STATES: Readonly<
  Record<string, Readonly<Record<string, GoalLoopNativeState>>>
> = {
  'goal-loop': {
    installing: { answer: at('installing') },
    'installing-again': { answer: at('installing-again') },
    reading: { answer: at('reading') },
    'reading-again': { answer: at('reading-again') },
    building: { answer: at('building') },
    working: { answer: at('working') },
    machine: { answer: at('machine') },
    'agent-away': { answer: at('agent-away') },
    limit: { answer: at('limit') },
    'next-try': { answer: at('next-try') },
    'no-agent': { answer: at('no-agent') },
    confirm: { answer: at('confirm') },
    'bring-in': { answer: at('bring-in') },
    'stop-asked': { answer: at('working'), steps: [{ press: 'Stop the loop' }] },
    between: { answer: at('between') },
    needs: { answer: at('needs') },
    'not-brought-in': { answer: at('not-brought-in') },
    'host-fault': { answer: at('host-fault') },
    'not-started': { answer: at('not-started') },
    'checkout-behind': { answer: at('checkout-behind') },
    'action-refused': {
      answer: at('host-fault'),
      steps: [{ press: 'Go on' }],
      routes: { [GO_ON_ROUTE]: refused(409, 'This loop is not waiting to go on.') },
    },
    'not-confirmed': { answer: at('not-confirmed') },
    budget: { answer: at('budget') },
    reached: { answer: at('reached') },
    'new-loop': { answer: at('reached'), steps: [{ press: 'New loop' }] },
    stopped: { answer: at('stopped') },
    ended: { answer: at('ended') },
    'only-kept': { answer: at('working'), steps: [{ press: 'Kept' }] },
    start: { answer: at('none') },
    'start-ready': {
      answer: at('none'),
      steps: [{ fill: 'Budget (required)', value: '250' }],
    },
    'no-goal': { answer: () => ({ projectId: FAKE_PROJECT_ID, goals: [] }) },
    'not-read': { answer: refused(503, 'The backend is starting.') },
  },
  'goal-loop-round': {
    kept: { answer: at('needs'), steps: [{ press: 'Add links for functions' }] },
    'change-open': {
      answer: at('needs'),
      steps: [{ press: 'Add links for functions' }, { press: '3 files' }],
    },
    dropped: { answer: at('needs'), steps: [{ press: 'Treat every string' }] },
    'not-built': {
      answer: at('needs'),
      steps: [{ press: 'Show all' }, { press: 'Parse decorators' }],
    },
    path: { answer: at('needs'), steps: [{ press: 'Accept symbol names' }] },
    void: { answer: at('needs'), steps: [{ press: 'Read JSON imports' }] },
  },
  'goal-loop-sign-off': {
    open: { answer: at('needs'), steps: [REVIEW] },
    'one-change': {
      answer: at('needs'),
      steps: [REVIEW, { press: 'The one change you approve' }],
    },
    reading: { answer: at('needs'), steps: [REVIEW], routes: { [DIFF_ROUTE]: ON_ITS_WAY } },
    'change-not-read': {
      answer: at('needs'),
      steps: [REVIEW],
      routes: { [DIFF_ROUTE]: refused(500, 'The repository could not be read.') },
    },
    'too-large': { answer: at('needs'), steps: [REVIEW], routes: { [DIFF_ROUTE]: TOO_LARGE } },
    reject: { answer: at('needs'), steps: [REVIEW, { press: 'Reject' }] },
    'pasted-answer': { answer: at('needs-pasted'), steps: [REVIEW] },
    'not-brought-in': { answer: at('not-brought-in'), steps: [REVIEW] },
    approved: {
      answer: at('needs'),
      steps: [REVIEW, { press: 'Approve' }],
      routes: { [SIGN_OFF_ROUTE]: ON_ITS_WAY },
    },
    'approval-refused': {
      answer: at('needs'),
      steps: [REVIEW, { press: 'Approve' }],
      routes: {
        [SIGN_OFF_ROUTE]: refused(
          409,
          'This is not the commit that was measured last. Read the sign-off again before you decide.',
        ),
      },
    },
  },
}

const TITLES: Readonly<Record<string, string>> = {
  'goal-loop': 'Loop tab',
  'goal-loop-round': 'Loop tab: a round',
  'goal-loop-sign-off': 'Loop tab: the sign-off',
}

function Loop({ answer, steps = [], routes = {} }: GoalLoopNativeState) {
  const diffOf: FixtureRoutes[string] = (_params, _query, body) =>
    fakeGoalLoopDiffOf(answer().loop, body as { baseRef: string; headRef: string })
  return (
    <OnFixtures routes={{ [LOOP_ROUTE]: answer, [DIFF_ROUTE]: diffOf, ...routes }}>
      <Acted steps={steps}>
        <View style={{ height: Dimensions.get('window').height }}>
          <OverlayProvider>
            <LoopView
              projectId={FAKE_PROJECT_ID}
              now={NOW}
              renderModelChip={() => (
                <View testID="app-model-chip">
                  <RunModelChip model={MODEL} />
                </View>
              )}
              onOpenRun={noop}
              onAsk={noop}
            />
          </OverlayProvider>
        </View>
      </Acted>
    </OnFixtures>
  )
}

const RUN_ROUTES: FixtureRoutes = {
  [LOOP_ROUTE]: at('building'),
  '/api/v1/process-runs': (_, query) => [GOAL_ROUND_RUN, ...fakeProcessRunsMatching(query)],
  [`/api/v1/process-runs/${GOAL_ROUND_RUN.id}`]: () => GOAL_ROUND_RUN,
}

/**
 * The Loop tab on a phone, `?view=goal-loop|goal-loop-round|goal-loop-sign-off&state=` one of
 * the web scene's of the same id, and the Loop chip where a round's run is shown:
 * `?view=goal-round-run&state=list|page`.
 */
export const GOAL_LOOP_VIEWS: readonly NativeView[] = [
  ...Object.entries(GOAL_LOOP_NATIVE_STATES).map(([id, states]) => ({
    id,
    title: TITLES[id] ?? id,
    render: (address: URLSearchParams) => (
      <Loop {...(states[address.get('state') ?? ''] ?? Object.values(states)[0]!)} />
    ),
  })),
  {
    id: 'goal-round-run',
    title: 'A round of a goal loop: its row and its page',
    render: (address) => (
      <OnFixtures routes={RUN_ROUTES}>
        {address.get('state') === 'page' ? (
          <ProcessPipeline runId={GOAL_ROUND_RUN.id} onOpenLoop={noop} />
        ) : (
          <ProcessRunsView projectId={FAKE_PROJECT_ID} onSelectRun={noop} onOpenSettings={noop} />
        )}
      </OnFixtures>
    ),
  },
]
