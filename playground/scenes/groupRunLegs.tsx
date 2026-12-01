import type { ProcessGroupLeg, ProcessGroupRun, ProcessRun } from 'thefactory-tools/types'
import { processStepStates } from 'thefactory-tools/utils'
import { processRunLaunchGrant, type DependencyResolution } from 'thefactory-ui/headless'
// Not on the package's public surface: the pipeline draws its rows itself, and the
// launch card its fields. The showcase reaches into the source for them.
import ProcessRunLaunchPanel from '../../src/web/compound/chat/ProcessRunLaunchPanel'
import ProcessGroupParentLink from '../../src/web/compound/process/ProcessGroupParentLink'
import RunGroupStoryAttach from '../../src/web/compound/process/RunGroupStoryAttach'
import { PipelineNode } from '../../src/web/compound/process/ProcessPipeline'
import {
  FAKE_GROUP_LAUNCH_VALUES,
  FAKE_GROUP_LAUNCH_PROCESSES,
  FAKE_GROUP_LEGS_PROCESS,
  fakeGroupLaunchForm,
  fakeGroupLegsRun,
  type FakeProcessLaunchBody,
} from '../../src/fakeBackend/fixtures/groupProcessLaunch'
import { FAKE_GROUP_STORIES } from '../../src/fakeBackend/fixtures/account'
import { FAKE_GROUP_ID } from '../../src/fakeBackend/fixtures/projects'
import type { Scene } from '../showcase/types'
import { OnFixtures, type FixtureRoutes } from './onFixtures'

const noop = () => {}
const NOW = Date.parse('2026-12-01T09:00:00Z')
const unresolved = (id: string): DependencyResolution => ({
  id,
  code: 'STORY_NOT_FOUND',
  message: '',
})

const leg = (over: Partial<ProcessGroupLeg> & Pick<ProcessGroupLeg, 'id'>): ProcessGroupLeg => ({
  projectId: over.id,
  storyId: `story-${over.id}`,
  title: 'ABC-321 Weekly review',
  dependsOn: [],
  status: 'running',
  runId: `run-${over.id}`,
  ...over,
})

const legsRun = (status: ProcessGroupRun['status'], legs: ProcessGroupLeg[]): ProcessGroupRun => ({
  id: 'group-run-abc-321',
  groupId: FAKE_GROUP_ID,
  groupStoryId: 'group-story-1',
  parentRunId: 'run-build-across',
  parentStepId: 'build',
  title: 'ABC-321 Weekly review',
  status,
  buildMode: 'on-branch',
  legs,
  startedAt: NOW - 40 * 60_000,
  updatedAt: NOW,
})

const BUILDING = legsRun('running', [
  leg({ id: 'shop-api', status: 'running' }),
  leg({ id: 'shop-admin', status: 'blocked', dependsOn: ['shop-api'] }),
])
const AT_SIGN_OFF = {
  ...legsRun('parked', [
    leg({ id: 'shop-api', status: 'at-sign-off' }),
    leg({ id: 'shop-admin', status: 'at-sign-off', dependsOn: ['shop-api'] }),
  ]),
  park: { reason: 'sign-off', message: 'Both legs are ready to sign off.', parkedAt: NOW },
} as ProcessGroupRun

/** The group's own run, waiting on the legs its Build step runs as. */
const RUN: ProcessRun = {
  id: 'run-build-across',
  scope: { kind: 'group', groupId: FAKE_GROUP_ID },
  groupId: FAKE_GROUP_ID,
  groupStoryId: 'group-story-1',
  title: FAKE_GROUP_LEGS_PROCESS.name,
  status: 'running',
  cursor: { stepId: 'build', iteration: 1 },
  loopCounts: {},
  startedAt: NOW - 50 * 60_000,
  updatedAt: NOW,
  plan: {
    definitionId: FAKE_GROUP_LEGS_PROCESS.id,
    definitionScope: 'global',
    definitionVersion: 1,
    name: FAKE_GROUP_LEGS_PROCESS.name,
    steps: FAKE_GROUP_LEGS_PROCESS.steps,
    loops: [],
    frozenAt: 0,
  },
  ledger: [
    {
      id: 'plan-1',
      stepId: 'plan',
      iteration: 1,
      status: 'done',
      outcome: 'passed',
      summary: 'shop-api adds the weekly endpoint; shop-admin shows it, after the API.',
      startedAt: NOW - 50 * 60_000,
      endedAt: NOW - 40 * 60_000,
    },
    {
      id: 'build-1',
      stepId: 'build',
      iteration: 1,
      status: 'running',
      legsGroupRunId: 'group-run-abc-321',
      startedAt: NOW - 40 * 60_000,
    },
  ],
} as ProcessRun

function LegsStep({ group }: { group: ProcessGroupRun }) {
  const state = processStepStates(RUN).find((one) => one.step.id === 'build')!
  return (
    <OnFixtures routes={{ '/api/v1/process-group-runs/{groupRunId}': () => group }}>
      <ol className="m-0 w-full max-w-[720px] list-none p-0">
        <PipelineNode
          run={RUN}
          state={state}
          now={NOW}
          stopHolder={undefined}
          managerLine={undefined}
          addedTag={undefined}
          resolveDependency={unresolved}
          onDrill={noop}
          onOpenPanel={noop}
          onOpenGroupRun={noop}
        />
      </ol>
    </OnFixtures>
  )
}

function Attach() {
  return (
    <OnFixtures routes={{ '/api/v1/groups/{groupId}/group-stories': () => FAKE_GROUP_STORIES }}>
      <div className="w-full max-w-[720px] pb-3">
        <RunGroupStoryAttach run={fakeGroupLegsRun()} onAttach={async () => true} />
      </div>
    </OnFixtures>
  )
}

function BackLink() {
  return (
    <OnFixtures routes={{ '/api/v1/process-runs/{runId}': () => RUN }}>
      <div className="w-full max-w-[720px] rounded-lg border border-(--border-subtle) bg-(--surface-raised) pb-2.5">
        <ProcessGroupParentLink group={AT_SIGN_OFF} onOpen={noop} />
      </div>
    </OnFixtures>
  )
}

const LAUNCH_ROUTES: FixtureRoutes = {
  '/api/v1/processes': () => FAKE_GROUP_LAUNCH_PROCESSES,
  '/api/v1/groups/{groupId}/group-stories': () => FAKE_GROUP_STORIES,
  'POST /api/v1/process-runs/preview': (_, __, body) =>
    fakeGroupLaunchForm(body as FakeProcessLaunchBody),
}

function LegsLaunch() {
  const grant = processRunLaunchGrant({
    processId: FAKE_GROUP_LEGS_PROCESS.id,
    chatRunner: 'api',
    agent: { inputValues: FAKE_GROUP_LAUNCH_VALUES },
    onLaunch: async () => {},
    onCancel: noop,
  })
  return (
    <OnFixtures routes={LAUNCH_ROUTES}>
      <div className="w-full max-w-[720px]">
        <ProcessRunLaunchPanel grant={grant} scope={{ kind: 'group', groupId: FAKE_GROUP_ID }} />
      </div>
    </OnFixtures>
  )
}

export const GROUP_RUN_LEGS_SCENES: Scene[] = [
  {
    id: 'group-run-legs',
    title: 'A group’s run changes code through legs',
    component:
      'ProcessRunLaunchPanel · LaunchGroupStoryChooser · PipelineNode · ProcessGroupRunChip · ProcessGroupParentLink · RunGroupStoryAttach',
    group: 'Process',
    description:
      'A group’s own run has no checkout: its nested process step runs once per part of a group story, each leg an ordinary run in that part’s project, on its own branch with its own checks and PR. The launch card offers the group’s group stories; left as “The planner writes it”, the run’s planning step writes the group story itself and the legs step runs that one. On the run, the step shows the group run its legs run as — the same card a group launch leaves in a chat — and opens it, where the one sign-off shows every leg side by side; the group run links back to the run and step it carries out.',
    states: [
      {
        id: 'launch',
        title: 'Group story: picked or planned',
        description:
          'The process runs “Build in each project” as legs: the card starts on “The planner writes it” and lists the group’s group stories with parts to pick from instead.',
        render: () => <LegsLaunch />,
      },
      {
        id: 'building',
        title: 'Legs at work',
        description: 'The step waits on its group run: one leg building, the other waiting for it.',
        render: () => <LegsStep group={BUILDING} />,
      },
      {
        id: 'sign-off',
        title: 'Legs at sign-off',
        description:
          'Every leg is ready: the card opens the group run, where one sign-off decides them all.',
        render: () => <LegsStep group={AT_SIGN_OFF} />,
      },
      {
        id: 'attach',
        title: 'No group story',
        description:
          'The planning step wrote no group story, so the legs step stopped: the run’s page offers the group’s group stories, and Attach starts the legs at once — saying so before the server answers.',
        render: () => <Attach />,
      },
      {
        id: 'back-link',
        title: 'Back to the run',
        description:
          'Under the group run’s header: the run and step it carries out, one click back to it.',
        render: () => <BackLink />,
      },
    ],
  },
]
