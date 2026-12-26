import type {
  ProcessGroupRun,
  ProcessPark,
  ProcessRun,
  ProcessWaitingAsk,
} from 'thefactory-tools/types'

import type { GroupPlanLegView, GroupPlanView } from './groupPlanGateTypes'
import { groupPlanLegAtGate } from './groupPlanHold'
import type {
  GroupPullRequestsRead,
  GroupSignOffData,
  GroupSignOffPullRequest,
  GroupSignOffRepo,
} from './groupSignOffTypes'
import type { GroupStops, StopRef } from './stopKeyTypes'

function askKey(ask: ProcessWaitingAsk | undefined): unknown {
  if (!ask) return null
  const ids = [ask.request?.actionId, ask.featureQuestionId, ...itemIds(ask)].filter(Boolean)
  return ids.length > 0 ? ids : [ask.kind, ask.title, ask.detail]
}

function itemIds(ask: ProcessWaitingAsk): string[] {
  return (ask.items ?? []).map((item) => item.request.actionId)
}

/**
 * Which stop a run stands at: another once it stopped again, stopped for
 * another reason, or its waiting agent asks something else — the same while
 * its record is only read again. Nothing for a run that is not stopped. Pure.
 */
export function processStopRef(
  run: Pick<ProcessRun, 'id'> & { park?: ProcessPark },
): StopRef | undefined {
  const park = run.park
  if (!park) return undefined
  return {
    key: JSON.stringify([run.id, park.parkedAt, park.reason, park.stepId, askKey(park.ask)]),
    ...(park.parkedAt !== undefined ? { parkedAt: park.parkedAt } : {}),
  }
}

/** Which stop of its own a group run stands at: another once it stopped again or for another reason. Nothing for one that is not stopped. Pure. */
export function processGroupStopKey(
  group: Pick<ProcessGroupRun, 'id' | 'park'>,
): string | undefined {
  const { park } = group
  return park && JSON.stringify([group.id, park.parkedAt, park.reason, park.legId])
}

/**
 * Which decision a group's sign-off stands at: another once a repo's run, when
 * it stopped, its standing or the work it would bring in changed. Its outputs, recording and
 * attachments are worked on while it is decided, so they never count, and a pull
 * request that cannot be read stands as it was last read (`lastRead`). Pure.
 */
export function groupSignOffStopKey(
  data: GroupSignOffData,
  lastRead: GroupPullRequestsRead = {},
): string {
  return JSON.stringify([
    data.groupRunId,
    data.status,
    data.canDecide,
    data.repos.map((repo) => {
      const { state, files } = pullRequestStanding(repo, lastRead)
      return [repo.legId, repo.runId, repo.parkedAt, repo.status, repo.branch, state, files]
    }),
  ])
}

function pullRequestStanding(
  repo: GroupSignOffRepo,
  lastRead: GroupPullRequestsRead,
): Partial<GroupSignOffPullRequest> {
  const before = lastRead[repo.legId]
  const unread = repo.pullRequest?.state === 'unread'
  return (unread && before?.runId === repo.runId && before?.pullRequest) || repo.pullRequest || {}
}

/** Each repo's pull request as it was last read, over what was read `before`. Pure. */
export function groupPullRequestsRead(
  data: GroupSignOffData,
  before: GroupPullRequestsRead = {},
): GroupPullRequestsRead {
  return Object.fromEntries(
    data.repos.map((repo) => [
      repo.legId,
      { runId: repo.runId, pullRequest: pullRequestStanding(repo, before) },
    ]),
  )
}

/** The sign-offs a group's decision is about, as shown: each held repo's. Pure. */
export function groupSignOffStops(data: Pick<GroupSignOffData, 'repos'>): GroupStops {
  return Object.fromEntries(
    data.repos.flatMap(({ legId, parkedAt }) =>
      parkedAt === undefined ? [] : [[legId, parkedAt]],
    ),
  )
}

/** The plan gates a group's decision is about, as shown: each story's at its gate. Pure. */
export function groupPlanStops(view: Pick<GroupPlanView, 'legs'>): GroupStops {
  return Object.fromEntries(
    view.legs.filter(groupPlanLegAtGate).map((leg) => [leg.legId, leg.park!.parkedAt]),
  )
}

/** Which plan a group's story stands at: another once it is planned again, sent back or decided. Pure. */
export function groupPlanLegStopKey(leg: GroupPlanLegView): string {
  return JSON.stringify([
    leg.legId,
    leg.runId,
    leg.standing,
    leg.status,
    leg.park?.reason,
    leg.park?.stepId,
    leg.park?.parkedAt,
    leg.plan?.changeRequests.length,
  ])
}

/** Which decision a group's plan stands at: another once the plans waiting at their gate are no longer the same. Pure. */
export function groupPlanStopKey(view: Pick<GroupPlanView, 'groupRunId' | 'legs'>): string {
  return JSON.stringify([
    view.groupRunId,
    ...view.legs.filter(groupPlanLegAtGate).map(groupPlanLegStopKey),
  ])
}
