import type { ProcessGroupRun } from 'thefactory-tools/types'
import type {
  GetProcessGroupPlanResponse,
  ListGroupStoriesResponse,
} from '../../headless/api/generated/types.gen'
import { FAKE_GROUP_ID } from './projects'
import { FAKE_AT_MS, FAKE_STAMP } from './stamps'

const GROUP_STORY_ID = 'group-story-rejected-plan'

const LEGS: ProcessGroupRun['legs'] = [
  {
    id: 'leg-tools',
    projectId: 'thefactory-tools',
    storyId: 'story-rejected-tools',
    title: 'Close an ended plan',
    dependsOn: [],
    status: 'cancelled',
  },
  {
    id: 'leg-ui',
    projectId: 'thefactory-ui',
    storyId: 'story-rejected-ui',
    title: 'An x on the ended plan',
    dependsOn: ['leg-tools'],
    status: 'cancelled',
  },
]

const HOLD = {
  legs: [
    { legId: 'leg-tools', runId: 'run-plan-rejected-tools' },
    { legId: 'leg-ui', runId: 'run-plan-rejected-ui' },
  ],
}

/** A fake group story run whose plan the person rejected: it ended, nothing of the plan went ahead. */
export const FAKE_REJECTED_PLAN_GROUP_RUN: ProcessGroupRun = {
  id: 'group-run-rejected-plan',
  groupId: FAKE_GROUP_ID,
  title: 'Close an ended plan',
  groupStoryId: GROUP_STORY_ID,
  status: 'cancelled',
  legs: LEGS,
  planHold: HOLD,
  startedAt: FAKE_AT_MS,
  updatedAt: FAKE_AT_MS,
  endedAt: FAKE_AT_MS,
}

/** That run's plan, rejected: every story stays as it was, each still opening its planning run. */
export const FAKE_REJECTED_PLAN: GetProcessGroupPlanResponse = {
  groupRunId: FAKE_REJECTED_PLAN_GROUP_RUN.id,
  groupId: FAKE_GROUP_ID,
  title: FAKE_REJECTED_PLAN_GROUP_RUN.title,
  legs: HOLD.legs.map(({ legId, runId }) => {
    const leg = LEGS.find((l) => l.id === legId)!
    return {
      legId,
      projectId: leg.projectId,
      storyId: leg.storyId,
      title: leg.title,
      runId,
      status: 'cancelled',
      standing: 'rejected' as const,
    }
  }),
  ended: true,
}

/** The group story whose latest run's plan was rejected: its page shows that plan until dismissed. */
export const FAKE_REJECTED_PLAN_GROUP_STORY: ListGroupStoriesResponse[number] = {
  id: GROUP_STORY_ID,
  groupId: FAKE_GROUP_ID,
  groupTitle: 'Overseer',
  title: FAKE_REJECTED_PLAN_GROUP_RUN.title,
  description: 'A group plan that ended without going ahead can be closed for good.',
  parts: LEGS.map((l) => ({ projectId: l.projectId, storyId: l.storyId })),
  partViews: LEGS.map((l) => ({
    projectId: l.projectId,
    projectTitle: l.projectId,
    storyId: l.storyId,
    storyTitle: l.title,
    status: 'pending',
    featuresDone: 0,
    featuresTotal: 0,
    needs: [],
    step: l.dependsOn.length > 0 ? 2 : 1,
    features: [],
  })),
  linkViews: [],
  steps: [[LEGS[0]!.storyId], [LEGS[1]!.storyId]],
  problems: [],
  status: 'pending',
  latestRun: {
    groupRunId: FAKE_REJECTED_PLAN_GROUP_RUN.id,
    title: FAKE_REJECTED_PLAN_GROUP_RUN.title,
    status: 'cancelled',
    planning: true,
    legs: LEGS.map((l) => ({
      legId: l.id,
      projectId: l.projectId,
      storyId: l.storyId,
      status: l.status,
    })),
    startedAt: FAKE_AT_MS,
  },
  ...FAKE_STAMP,
}
