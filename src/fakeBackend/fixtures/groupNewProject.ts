import type {
  ProcessGroupLeg,
  ProcessGroupNewProject,
  ProcessGroupRun,
} from 'thefactory-tools/types'
import type { GetProcessGroupPlanResponse } from '../../headless/api/generated/types.gen'
import { FAKE_GROUP_ID } from './projects'
import { FAKE_AT_MS } from './stamps'

/** The project a fake group plan creates: its legs wait for nothing, the others wait for it. */
export const FAKE_NEW_PROJECT: ProcessGroupNewProject = {
  projectId: 'thefactory-video',
  title: 'TheFactory Video',
  path: '/fake/projects/thefactory-video',
  scaffoldFrom: 'thefactory-tools',
  remote: 'github',
  groupId: FAKE_GROUP_ID,
}

/** Why creating the fake new project failed, as the host says it. */
export const FAKE_NEW_PROJECT_FAILURE =
  'Creating the GitHub repository failed: the GitHub connection is not signed in.'

const leg = (
  over: Pick<ProcessGroupLeg, 'id' | 'projectId' | 'title'> & Partial<ProcessGroupLeg>,
): ProcessGroupLeg => ({
  storyId: `story-${over.id}`,
  dependsOn: [],
  status: 'planning',
  ...over,
})

const LEGS: ProcessGroupLeg[] = [
  leg({
    id: 'leg-video',
    projectId: FAKE_NEW_PROJECT.projectId,
    title: 'Video in its own package',
  }),
  leg({
    id: 'leg-tools',
    projectId: 'thefactory-tools',
    title: 'Use the video package',
    dependsOn: ['leg-video'],
    runId: 'run-plan-tools',
  }),
  leg({
    id: 'leg-ui',
    projectId: 'thefactory-ui',
    title: 'Player from the video package',
    dependsOn: ['leg-tools'],
    runId: 'run-plan-ui',
  }),
]

const HOLD = {
  legs: [
    { legId: 'leg-tools', runId: 'run-plan-tools' },
    { legId: 'leg-ui', runId: 'run-plan-ui' },
  ],
}

/** A fake group run whose plan creates a new project, its stories planned first. */
export const FAKE_NEW_PROJECT_GROUP_RUN: ProcessGroupRun = {
  id: 'group-run-new-package',
  groupId: FAKE_GROUP_ID,
  title: 'Video in its own package',
  status: 'running',
  legs: LEGS,
  newProjects: [FAKE_NEW_PROJECT],
  planHold: HOLD,
  plannedBy: HOLD,
  startedAt: FAKE_AT_MS,
  updatedAt: FAKE_AT_MS,
}

const { planHold: _hold, ...APPROVED } = FAKE_NEW_PROJECT_GROUP_RUN

/** The same group run once approved, stopped because its new project could not be created. */
export const FAKE_NEW_PROJECT_FAILED_GROUP_RUN: ProcessGroupRun = {
  ...APPROVED,
  id: 'group-run-new-package-failed',
  status: 'parked',
  legs: LEGS.map((l) => ({ ...l, status: 'blocked' })),
  newProjects: [{ ...FAKE_NEW_PROJECT, error: FAKE_NEW_PROJECT_FAILURE }],
  park: {
    reason: 'new-project-failed',
    message: `${FAKE_NEW_PROJECT.projectId} could not be created. ${FAKE_NEW_PROJECT_FAILURE}`,
    parkedAt: FAKE_AT_MS,
  },
}

const AT_GATE = { reason: 'gate', stepId: 'plan-gate', message: 'Approve the plan to start.' }

const planned = (legId: string, features: Array<[string, string]>) => ({
  storyId: `story-${legId}`,
  runId: `run-plan-${legId.replace('leg-', '')}`,
  spec: [],
  features: features.map(([id, t]) => ({ id, title: t, mark: 'new' as const, changed: [] })),
  questions: [],
  changeRequests: [],
  notReady: [],
})

/** The fake group run's plan at its gate: the stories in projects that exist, planned. */
export const FAKE_NEW_PROJECT_PLAN: GetProcessGroupPlanResponse = {
  groupRunId: FAKE_NEW_PROJECT_GROUP_RUN.id,
  groupId: FAKE_GROUP_ID,
  title: FAKE_NEW_PROJECT_GROUP_RUN.title,
  legs: [
    {
      legId: 'leg-tools',
      projectId: 'thefactory-tools',
      storyId: 'story-leg-tools',
      title: 'Use the video package',
      runId: 'run-plan-tools',
      status: 'parked',
      park: AT_GATE,
      plan: planned('leg-tools', [['f-use', 'Use thefactory-video ^0.1.0']]),
    },
    {
      legId: 'leg-ui',
      projectId: 'thefactory-ui',
      storyId: 'story-leg-ui',
      title: 'Player from the video package',
      runId: 'run-plan-ui',
      status: 'parked',
      park: AT_GATE,
      plan: planned('leg-ui', [['f-player', 'Player reads from thefactory-video']]),
    },
  ],
}
