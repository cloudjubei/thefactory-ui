import type {
  ProcessGroupLeg,
  ProcessGroupNewProject,
  ProcessGroupRun,
  ProjectPublishing,
} from 'thefactory-tools/types'
import type { GetProcessGroupPlanResponse } from '../../headless/api/generated/types.gen'
import { FAKE_GROUP_ID } from './projects'

const LIBRARY_PUBLISHING: ProjectPublishing = {
  visibility: 'private',
  license: 'Apache-2.0',
  npmAccess: 'public',
}
const PRODUCT_PUBLISHING: ProjectPublishing = {
  visibility: 'private',
  license: 'FSL-1.1-ALv2',
  npmAccess: 'none',
}
import { FAKE_AT_MS } from './stamps'

/** The project a fake group plan creates: its legs wait for nothing, the others wait for it. */
export const FAKE_NEW_PROJECT: ProcessGroupNewProject = {
  projectId: 'thefactory-video',
  title: 'TheFactory Video',
  path: '/fake/projects/thefactory-video',
  scaffoldFrom: 'thefactory-tools',
  remote: 'github',
  ...LIBRARY_PUBLISHING,
  groupId: FAKE_GROUP_ID,
}

/** A part of the product a fake group plan creates beside the library: FSL-licensed, not published to npm. */
export const FAKE_PRODUCT_PROJECT: ProcessGroupNewProject = {
  projectId: 'thefactory-player',
  title: 'TheFactory Player',
  path: '/fake/projects/thefactory-player',
  scaffoldFrom: 'thefactory-ui',
  remote: 'github',
  ...PRODUCT_PUBLISHING,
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

const AT_GATE = {
  parkedAt: 7,
  reason: 'gate',
  stepId: 'plan-gate',
  message: 'Approve the plan to start.',
}

const planned = (legId: string, features: Array<[string, string]>) => ({
  storyId: `story-${legId}`,
  runId: `run-plan-${legId.replace('leg-', '')}`,
  spec: [],
  features: features.map(([id, t]) => ({ id, title: t, mark: 'new' as const, changed: [] })),
  questions: [],
  changeRequests: [],
  notReady: [],
})

/** The fake group run's plan at its gate: the stories in projects that exist, planned, and the new project it was launched with, its publishing still the person's to change. */
export const FAKE_NEW_PROJECT_PLAN: GetProcessGroupPlanResponse = {
  groupRunId: FAKE_NEW_PROJECT_GROUP_RUN.id,
  groupId: FAKE_GROUP_ID,
  title: FAKE_NEW_PROJECT_GROUP_RUN.title,
  newProjects: [FAKE_NEW_PROJECT],
  legs: [
    {
      legId: 'leg-tools',
      projectId: 'thefactory-tools',
      storyId: 'story-leg-tools',
      title: 'Use the video package',
      runId: 'run-plan-tools',
      status: 'parked',
      standing: 'waiting',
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
      standing: 'waiting',
      park: AT_GATE,
      plan: planned('leg-ui', [['f-player', 'Player reads from thefactory-video']]),
    },
  ],
}

const LEG_PLANNED_LEGS: ProcessGroupLeg[] = [
  leg({ id: 'leg-tools', projectId: 'thefactory-tools', title: 'Video in its own package' }),
  leg({ id: 'leg-backend', projectId: 'thefactory-backend', title: 'Backend reads the package' }),
]

const LEG_PLANNED_HOLD = {
  legs: [
    { legId: 'leg-tools', runId: 'run-plan-tools' },
    { legId: 'leg-backend', runId: 'run-plan-backend' },
  ],
}

/** A fake group story run launched with no new project, whose tools planner planned one at the gate. */
export const FAKE_LEG_PLANNED_GROUP_RUN: ProcessGroupRun = {
  id: 'group-run-leg-planned-package',
  groupId: FAKE_GROUP_ID,
  title: 'thefactory-video: video in its own package',
  groupStoryId: 'group-story-video-package',
  status: 'running',
  legs: LEG_PLANNED_LEGS,
  planHold: LEG_PLANNED_HOLD,
  startedAt: FAKE_AT_MS,
  updatedAt: FAKE_AT_MS,
}

/** That run's plan at its gate: the project its tools planner planned, and the order approving starts. */
export const FAKE_LEG_PLANNED_PLAN: GetProcessGroupPlanResponse = {
  groupRunId: FAKE_LEG_PLANNED_GROUP_RUN.id,
  groupId: FAKE_GROUP_ID,
  title: FAKE_LEG_PLANNED_GROUP_RUN.title,
  legs: [
    {
      legId: 'leg-tools',
      projectId: 'thefactory-tools',
      storyId: 'story-leg-tools',
      title: 'Video in its own package',
      runId: 'run-plan-tools',
      status: 'parked',
      standing: 'waiting',
      park: AT_GATE,
      plan: planned('leg-tools', [
        ['f-move', 'Move the video core into thefactory-video'],
        ['f-use', 'thefactory-tools uses thefactory-video'],
      ]),
    },
    {
      legId: 'leg-backend',
      projectId: 'thefactory-backend',
      storyId: 'story-leg-backend',
      title: 'Backend reads the package',
      runId: 'run-plan-backend',
      status: 'parked',
      standing: 'waiting',
      park: AT_GATE,
      plan: planned('leg-backend', [
        ['f-read', 'Backend video imports come from thefactory-video'],
      ]),
    },
  ],
  newProjects: [
    {
      ...FAKE_NEW_PROJECT,
      storyTitle: 'Create the thefactory-video package',
      features: [
        {
          title: 'Package scaffold',
          description: 'The package builds and tests on its own.',
          acceptance: 'npm run build passes in thefactory-video.',
        },
      ],
      neededBy: ['leg-tools'],
    },
  ],
  order: [
    { id: FAKE_NEW_PROJECT.projectId, projectId: FAKE_NEW_PROJECT.projectId, dependsOn: [] },
    { id: 'leg-tools', projectId: 'thefactory-tools', dependsOn: [FAKE_NEW_PROJECT.projectId] },
    { id: 'leg-backend', projectId: 'thefactory-backend', dependsOn: ['leg-tools'] },
  ],
}

/** A fake group story run whose planners planned a library and a part of the product, at its plan gate. */
export const FAKE_PUBLISHING_GROUP_RUN: ProcessGroupRun = {
  ...FAKE_LEG_PLANNED_GROUP_RUN,
  id: 'group-run-new-package-publishing',
  title: 'thefactory-video and its player',
}

/** That run's plan: the library with its defaults (Apache-2.0, public npm) and the product part with its own (FSL-1.1-ALv2, unpublished). */
export const FAKE_PUBLISHING_PLAN: GetProcessGroupPlanResponse = {
  ...FAKE_LEG_PLANNED_PLAN,
  groupRunId: FAKE_PUBLISHING_GROUP_RUN.id,
  title: FAKE_PUBLISHING_GROUP_RUN.title,
  newProjects: [
    ...(FAKE_LEG_PLANNED_PLAN.newProjects ?? []),
    {
      ...FAKE_PRODUCT_PROJECT,
      storyTitle: 'Create the player',
      features: [
        {
          title: 'Player scaffold',
          description: 'The player builds and tests on its own.',
          acceptance: 'npm run build passes in thefactory-player.',
        },
      ],
      neededBy: ['leg-backend'],
    },
  ],
  order: [
    { id: FAKE_NEW_PROJECT.projectId, projectId: FAKE_NEW_PROJECT.projectId, dependsOn: [] },
    {
      id: FAKE_PRODUCT_PROJECT.projectId,
      projectId: FAKE_PRODUCT_PROJECT.projectId,
      dependsOn: [],
    },
    { id: 'leg-tools', projectId: 'thefactory-tools', dependsOn: [FAKE_NEW_PROJECT.projectId] },
    {
      id: 'leg-backend',
      projectId: 'thefactory-backend',
      dependsOn: ['leg-tools', FAKE_PRODUCT_PROJECT.projectId],
    },
  ],
}
