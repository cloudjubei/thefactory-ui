import type {
  ProcessGroupNewProjectPublishing,
  ProcessGroupParkReason,
  ProcessGroupResumeChoice,
  ProcessGroupResumeInput,
  ProcessGroupRun,
} from 'thefactory-tools/types'
import type {
  GetProcessGroupPlanResponse,
  ListGroupStoriesResponse,
} from '../headless/api/generated/types.gen'
import {
  FAKE_LEG_PLANNED_GROUP_RUN,
  FAKE_LEG_PLANNED_PLAN,
  FAKE_NEW_PROJECT_FAILED_GROUP_RUN,
  FAKE_NEW_PROJECT_GROUP_RUN,
  FAKE_NEW_PROJECT_PLAN,
  FAKE_PUBLISHING_GROUP_RUN,
  FAKE_PUBLISHING_PLAN,
} from './fixtures/groupNewProject'
import { FAKE_REJECTED_PLAN, FAKE_REJECTED_PLAN_GROUP_RUN } from './fixtures/groupPlanRejected'

type Refuse = (status: 400 | 404 | 409, message: string) => never

type GroupStories = ListGroupStoriesResponse

const ENDED: readonly ProcessGroupRun['status'][] = ['succeeded', 'failed', 'cancelled']

const ANSWERS: Partial<Record<ProcessGroupParkReason, readonly ProcessGroupResumeChoice[]>> = {
  'new-project-failed': ['retry-new-project', 'abandon'],
}

function publishedAs<T extends ProcessGroupNewProjectPublishing>(
  project: T,
  choices: readonly ProcessGroupNewProjectPublishing[],
): T {
  const choice = choices.find((c) => c.projectId === project.projectId)
  if (!choice) return project
  const { visibility, license, npmAccess } = choice
  return { ...project, visibility, license, npmAccess }
}

/**
 * The fake backend's group runs: one whose plan creates a new project, its
 * stories at the plan gate, one launched with none whose leg planner planned
 * one at the gate, and one stopped because its new project could not
 * be created — answered as the real backend answers: Try again creates it and
 * starts the legs that wait for nothing; Stop ends the run. One more ended
 * with its plan rejected, whose plan the person can dismiss for good.
 */
export class FakeGroupRuns {
  private readonly _runs = new Map<string, ProcessGroupRun>(
    [
      FAKE_NEW_PROJECT_GROUP_RUN,
      FAKE_NEW_PROJECT_FAILED_GROUP_RUN,
      FAKE_LEG_PLANNED_GROUP_RUN,
      FAKE_REJECTED_PLAN_GROUP_RUN,
      FAKE_PUBLISHING_GROUP_RUN,
    ].map((r) => [r.id, structuredClone(r)]),
  )
  private readonly _plans = new Map<string, GetProcessGroupPlanResponse>(
    [FAKE_NEW_PROJECT_PLAN, FAKE_LEG_PLANNED_PLAN, FAKE_REJECTED_PLAN, FAKE_PUBLISHING_PLAN].map(
      (p) => [p.groupRunId, structuredClone(p)],
    ),
  )

  list(groupId: string): ProcessGroupRun[] {
    return [...this._runs.values()].filter((r) => r.groupId === groupId)
  }

  run(groupRunId: string): ProcessGroupRun | undefined {
    return this._runs.get(groupRunId)
  }

  plan(groupRunId: string): GetProcessGroupPlanResponse | undefined {
    return this._plans.get(groupRunId)
  }

  /** Group stories as the host reads them: each latest run's plan said dismissed once it was. */
  groupStories(stories: GroupStories): GroupStories {
    return stories.map((story) => {
      const latest = story.latestRun
      if (!latest || this._runs.get(latest.groupRunId)?.planDismissedAt === undefined) return story
      return { ...story, latestRun: { ...latest, planDismissed: true } }
    })
  }

  /** Keep the person's dismissal of a group run's plan, as the host does: refused while it is decided. */
  dismissPlan(groupRunId: string, refuse: Refuse, now: number = Date.now()): ProcessGroupRun {
    const run = this._runs.get(groupRunId) ?? refuse(404, 'Group run not found.')
    if (run.planDismissedAt !== undefined) return run
    if (run.planHold && !ENDED.includes(run.status)) {
      return refuse(409, 'This group’s plan is still being decided — approve or reject it first.')
    }
    const next = { ...run, planDismissedAt: now }
    this._runs.set(groupRunId, next)
    const plan = this._plans.get(groupRunId)
    if (plan) this._plans.set(groupRunId, { ...plan, planDismissedAt: now })
    return next
  }

  /**
   * A decision at the plan gate, as the real backend takes it: approving
   * writes the publishing chosen for the new projects the plan shows — onto
   * the run too for one it was launched with — and refuses one it does not
   * show. The plan stays at its gate.
   */
  decide(
    groupRunId: string,
    body: { choice: string; newProjects?: readonly ProcessGroupNewProjectPublishing[] },
    refuse: Refuse,
  ): GetProcessGroupPlanResponse {
    const plan = this._plans.get(groupRunId) ?? refuse(404, 'The group run is not planning.')
    if (body.choice !== 'approve' || !body.newProjects?.length) return plan
    const shown = plan.newProjects ?? []
    const unknown = body.newProjects.find((c) => !shown.some((p) => p.projectId === c.projectId))
    if (unknown) {
      return refuse(
        400,
        `There is no new project ${unknown.projectId} planned to choose its publishing for.`,
      )
    }
    const next = { ...plan, newProjects: shown.map((p) => publishedAs(p, body.newProjects!)) }
    this._plans.set(groupRunId, next)
    const run = this._runs.get(groupRunId)
    if (run?.newProjects) {
      this._runs.set(groupRunId, {
        ...run,
        newProjects: run.newProjects.map((p) => publishedAs(p, body.newProjects!)),
      })
    }
    return next
  }

  resume(
    groupRunId: string,
    input: ProcessGroupResumeInput,
    refuse: Refuse,
    now: number = Date.now(),
  ): ProcessGroupRun {
    const run = this._runs.get(groupRunId) ?? refuse(404, 'Group run not found.')
    if (!run.park) {
      return refuse(409, 'The group run is not waiting on an answer.')
    }
    if (!(ANSWERS[run.park.reason] ?? ['abandon']).includes(input.choice)) {
      return refuse(400, `This stop does not take ${input.choice}.`)
    }
    const { park: _park, ...going } = run
    const next =
      input.choice === 'abandon'
        ? { ...going, status: 'cancelled' as const, updatedAt: now }
        : this._created({ ...going, status: 'running', updatedAt: now }, now)
    this._runs.set(groupRunId, next)
    return next
  }

  private _created(run: ProcessGroupRun, now: number): ProcessGroupRun {
    return {
      ...run,
      newProjects: (run.newProjects ?? []).map(({ error: _error, ...p }) => ({
        ...p,
        createdAt: p.createdAt ?? now,
      })),
      legs: run.legs.map((l) =>
        l.status === 'blocked' && l.dependsOn.length === 0 ? { ...l, status: 'starting' } : l,
      ),
    }
  }
}
