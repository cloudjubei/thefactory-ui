import type {
  DeploymentRun,
  ProcessGroupLeg,
  ProcessGroupPackagePublish,
  ProcessGroupRun,
} from 'thefactory-tools/types'
import { PROCESS_GROUP_PACKAGE_PUBLISH_TEXT } from 'thefactory-tools/constants'
import {
  processGroupLegRows,
  type ProcessGroupLegRow,
  type UseProjectDeployment,
} from 'thefactory-ui/headless'
import {
  FAKE_DEPLOY_AT,
  FAKE_NPM_FROM,
  FAKE_NPM_PACKAGE,
} from '../../src/fakeBackend/fixtures/deployments'
import { npmReleaseAwaitingConfirm } from '../../src/fakeBackend/fixtures/npmReleaseRuns'
import { projectDeployment } from './deploymentFixtures'

/** The project whose merged leg makes the package, and the version its publish moves to. */
export const PACKAGE_PUBLISH_MAKER = 'thefactory-ui'
export const PACKAGE_PUBLISH_VERSION = '0.4.3'
const GROUP_RUN_ID = 'group-publish'

/** The fake's npm release of the package, walked to where it waits for the person's confirm. */
function confirmingRun(): DeploymentRun {
  return npmReleaseAwaitingConfirm(PACKAGE_PUBLISH_MAKER, 'patch')
}

/** The same release still building, before it asks for anything. */
function buildingRun(): DeploymentRun {
  const run = confirmingRun()
  const build = run.recipe.steps.findIndex((s) => s.id === 'build')
  const { pendingConfirmation: _asked, ...rest } = run
  return {
    ...rest,
    status: 'running',
    cursor: build,
    steps: Object.fromEntries(
      run.recipe.steps.map((step, i) => [
        step.id,
        i < build
          ? run.steps[step.id]!
          : i === build
            ? { status: 'running' as const, attempts: [{ startedAt: FAKE_DEPLOY_AT, logBytes: 0 }] }
            : { status: 'pending' as const, attempts: [] },
      ]),
    ),
  }
}

const CONFIRMING = confirmingRun()
const BUILDING = { ...buildingRun(), id: CONFIRMING.id }

const leg = (
  id: string,
  projectId: string,
  over: Partial<ProcessGroupLeg> = {},
): ProcessGroupLeg => ({
  id,
  projectId,
  storyId: `s-${id}`,
  title: over.title ?? `${projectId} story`,
  dependsOn: [],
  status: 'blocked',
  ...over,
})

const publish = (over: Partial<ProcessGroupPackagePublish>): ProcessGroupPackagePublish => ({
  packageName: FAKE_NPM_PACKAGE,
  from: FAKE_NPM_FROM,
  bump: 'patch',
  version: PACKAGE_PUBLISH_VERSION,
  waiting: [
    { legId: 'web', projectId: 'thefactory-overseer-web', spec: `^${PACKAGE_PUBLISH_VERSION}` },
    {
      legId: 'mobile',
      projectId: 'thefactory-overseer-mobile',
      spec: `^${PACKAGE_PUBLISH_VERSION}`,
    },
  ],
  state: 'publishing',
  waitReason: PROCESS_GROUP_PACKAGE_PUBLISH_TEXT.waitReason(
    FAKE_NPM_PACKAGE,
    PACKAGE_PUBLISH_VERSION,
  ),
  deploymentRunId: CONFIRMING.id,
  decidedAt: FAKE_DEPLOY_AT,
  updatedAt: FAKE_DEPLOY_AT,
  ...over,
})

function groupWith(
  made: ProcessGroupPackagePublish,
  status: ProcessGroupLeg['status'],
): ProcessGroupRun {
  const released = made.state === 'published' || made.state === 'skipped'
  const waitingStatus: ProcessGroupLeg['status'] = released ? 'running' : 'blocked'
  const group: ProcessGroupRun = {
    id: GROUP_RUN_ID,
    groupId: 'overseer',
    title: 'Video in the app',
    status: 'running',
    legs: [
      leg('ui', PACKAGE_PUBLISH_MAKER, {
        title: 'Video player component',
        runId: 'run-ui',
        status,
        packagePublish: made,
      }),
      leg('web', 'thefactory-overseer-web', {
        title: 'Play videos on the web',
        dependsOn: ['ui'],
        status: waitingStatus,
        ...(released ? { runId: 'run-web' } : {}),
      }),
      leg('mobile', 'thefactory-overseer-mobile', {
        title: 'Play videos on the phone',
        dependsOn: ['ui'],
        status: waitingStatus,
        ...(released ? { runId: 'run-mobile' } : {}),
      }),
    ],
    startedAt: FAKE_DEPLOY_AT - 3_600_000,
    updatedAt: FAKE_DEPLOY_AT,
  }
  if (made.state !== 'failed') return group
  const park = {
    reason: 'package-publish-failed' as const,
    legId: 'ui',
    message: [
      PROCESS_GROUP_PACKAGE_PUBLISH_TEXT.parked(
        PACKAGE_PUBLISH_MAKER,
        FAKE_NPM_PACKAGE,
        PACKAGE_PUBLISH_VERSION,
      ),
      made.problem?.message,
    ]
      .filter(Boolean)
      .join(' '),
    parkedAt: FAKE_DEPLOY_AT,
  }
  return { ...group, status: 'parked', park }
}

export type PackagePublishStateId = 'publishing' | 'confirming' | 'published' | 'parked'

export interface PackagePublishState {
  group: ProcessGroupRun
  rows: ProcessGroupLegRow[][]
  /** The maker's deployment as its hook hands it; none once nothing is left to show. */
  deployment?: UseProjectDeployment
}

function state(group: ProcessGroupRun, run?: DeploymentRun): PackagePublishState {
  return {
    group,
    rows: processGroupLegRows(group),
    ...(run
      ? {
          deployment: projectDeployment({
            recipe: run.recipe,
            runs: [run],
          }),
        }
      : {}),
  }
}

/** The group run's legs and the publish between them, at each point of the publish. */
export const PACKAGE_PUBLISH_STATES: Record<PackagePublishStateId, PackagePublishState> = {
  publishing: state(groupWith(publish({ state: 'publishing' }), 'package-publishing'), BUILDING),
  confirming: state(groupWith(publish({ state: 'confirming' }), 'package-publishing'), CONFIRMING),
  published: state(
    groupWith(publish({ state: 'published', published: PACKAGE_PUBLISH_VERSION }), 'integrated'),
  ),
  parked: state(
    groupWith(
      publish({
        state: 'failed',
        problem: { kind: 'declined', message: PROCESS_GROUP_PACKAGE_PUBLISH_TEXT.declined },
      }),
      'package-publish-failed',
    ),
  ),
}
