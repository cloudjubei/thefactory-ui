import type { GroupStoryView } from 'thefactory-ui/headless'
import { FakeGroupRuns } from '../../src/fakeBackend/FakeGroupRuns'
import {
  FAKE_LEG_PLANNED_GROUP_RUN,
  FAKE_LEG_PLANNED_PLAN,
} from '../../src/fakeBackend/fixtures/groupNewProject'
import {
  FAKE_REJECTED_PLAN_GROUP_RUN,
  FAKE_REJECTED_PLAN_GROUP_STORY,
} from '../../src/fakeBackend/fixtures/groupPlanRejected'
import type { FixtureRoutes } from './onFixtures'

const KEEP_MS = 900

/** How the host answers the x: keeps it, refuses it, or already kept it before the page opened. */
export type EndedPlanHost = 'keeps' | 'refuses' | 'kept'

const refuse = (status: number, message: string): never => {
  throw new Error(`${status} ${message}`)
}

/**
 * The fake backend's group runs behind a group story page: its group run, its
 * plan, and the x kept on the group run after a moment — or refused.
 */
export function endedPlanRoutes(host: EndedPlanHost): FixtureRoutes {
  const fake = new FakeGroupRuns()
  if (host === 'kept') fake.dismissPlan(FAKE_REJECTED_PLAN_GROUP_RUN.id, refuse)
  return {
    '/api/v1/process-group-runs/{groupRunId}': ({ groupRunId }) => fake.run(groupRunId ?? ''),
    '/api/v1/process-group-runs/{groupRunId}/plan': ({ groupRunId }) => fake.plan(groupRunId ?? ''),
    'POST /api/v1/process-group-runs/{groupRunId}/plan/dismiss': ({ groupRunId }) =>
      new Promise((resolve, reject) =>
        setTimeout(() => {
          if (host === 'refuses') reject(new Error('refused'))
          else resolve(fake.dismissPlan(groupRunId ?? '', refuse))
        }, KEEP_MS),
      ),
  }
}

/** The group story whose latest run's plan was rejected, as the host reads it — dismissed once kept. */
export function endedPlanStory(host: EndedPlanHost): GroupStoryView {
  const fake = new FakeGroupRuns()
  if (host === 'kept') fake.dismissPlan(FAKE_REJECTED_PLAN_GROUP_RUN.id, refuse)
  return fake.groupStories([FAKE_REJECTED_PLAN_GROUP_STORY])[0]!
}

/** The same group story once a new run of it started, its stories planned again: it shows its own plan. */
export const NEW_RUN_STORY: GroupStoryView = {
  ...FAKE_REJECTED_PLAN_GROUP_STORY,
  latestRun: {
    groupRunId: FAKE_LEG_PLANNED_GROUP_RUN.id,
    title: FAKE_REJECTED_PLAN_GROUP_STORY.title,
    status: 'running',
    planning: true,
    legs: FAKE_LEG_PLANNED_PLAN.legs.map((l) => ({
      legId: l.legId,
      projectId: l.projectId,
      storyId: l.storyId,
      status: 'planning',
    })),
    startedAt: FAKE_LEG_PLANNED_GROUP_RUN.startedAt,
  },
}
