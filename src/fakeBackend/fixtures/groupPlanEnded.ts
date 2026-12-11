import type { ProcessGroupRun } from 'thefactory-tools/types'

import type {
  GetProcessGroupPlanResponse,
  ListGroupStoriesResponse,
} from '../../headless/api/generated/types.gen'
import { FakeGroupRuns } from '../FakeGroupRuns'
import { FAKE_REJECTED_PLAN_GROUP_RUN, FAKE_REJECTED_PLAN_GROUP_STORY } from './groupPlanRejected'

const refuse = (status: number, message: string): never => {
  throw new Error(`${status} ${message}`)
}

/** The fake backend's group runs behind a rejected plan's group story: its x kept already when `kept`. */
export function endedPlanGroupRuns(kept: boolean): {
  run: (groupRunId: string) => ProcessGroupRun | undefined
  plan: (groupRunId: string) => GetProcessGroupPlanResponse | undefined
  dismissPlan: (groupRunId: string) => ProcessGroupRun
  story: () => ListGroupStoriesResponse[number]
} {
  const fake = new FakeGroupRuns()
  if (kept) fake.dismissPlan(FAKE_REJECTED_PLAN_GROUP_RUN.id, refuse)
  return {
    run: (groupRunId) => fake.run(groupRunId),
    plan: (groupRunId) => fake.plan(groupRunId),
    dismissPlan: (groupRunId) => fake.dismissPlan(groupRunId, refuse),
    story: () => fake.groupStories([FAKE_REJECTED_PLAN_GROUP_STORY])[0]!,
  }
}
