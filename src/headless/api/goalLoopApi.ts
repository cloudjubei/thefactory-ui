import type { GoalLoopAnswer, ProcessDecisionClient } from 'thefactory-tools/types'
import type {
  GoalLoopDiffRef,
  GoalLoopSignOffBody,
  GoalLoopStartBody,
} from '../utils/goalLoopViewTypes'
import { client } from './generated/client.gen'
import { getGitBranchDiffSummary } from './generated/sdk.gen'
import type { GitDiffSummary } from './generated/types.gen'

const JSON_HEADERS = { 'Content-Type': 'application/json' }
const LOOPS = '/api/v1/goal-loops'

const loopBase = (loopId: string): string => `${LOOPS}/${encodeURIComponent(loopId)}`

type Decided = { decidedVia: ProcessDecisionClient }

async function post(url: string, body: object): Promise<GoalLoopAnswer> {
  const { data } = await client.post({ url, body, headers: JSON_HEADERS, throwOnError: true })
  return data as GoalLoopAnswer
}

/**
 * A project's approved goals and its loop. This and the calls below are written
 * by hand until the SDK is generated from their routes.
 */
export async function readGoalLoop(projectId: string): Promise<GoalLoopAnswer> {
  const { data } = await client.get({
    url: `/api/v1/projects/${encodeURIComponent(projectId)}/goal-loop`,
    throwOnError: true,
  })
  return data as GoalLoopAnswer
}

/** Start a loop on an approved goal; one loop runs at a time over the whole Overseer. */
export function startGoalLoop(body: GoalLoopStartBody): Promise<GoalLoopAnswer> {
  return post(LOOPS, body)
}

/** Stop a loop: the round in progress is dropped, everything kept stays. */
export function stopGoalLoop(loopId: string, body: Decided): Promise<GoalLoopAnswer> {
  return post(`${loopBase(loopId)}/stop`, body)
}

/** Start an ended loop again from its last kept commit. */
export function reviveGoalLoop(loopId: string, body: Decided): Promise<GoalLoopAnswer> {
  return post(`${loopBase(loopId)}/revive`, body)
}

/** Go on after a fault of the host, or without changes that no longer hold. */
export function goOnGoalLoop(loopId: string, body: Decided): Promise<GoalLoopAnswer> {
  return post(`${loopBase(loopId)}/go-on`, body)
}

/** Raise the budget by some dollars; a loop that waited for it goes on. */
export function raiseGoalLoopBudget(
  loopId: string,
  body: Decided & { byUsd: number },
): Promise<GoalLoopAnswer> {
  return post(`${loopBase(loopId)}/budget`, body)
}

/** Approve or reject what a loop kept; another commit than the measured one is refused (409). */
export function signOffGoalLoop(
  loopId: string,
  body: GoalLoopSignOffBody,
): Promise<GoalLoopAnswer> {
  return post(`${loopBase(loopId)}/sign-off`, body)
}

/** Note that the person has looked at the loop now. */
export function lookAtGoalLoop(loopId: string): Promise<GoalLoopAnswer> {
  return post(`${loopBase(loopId)}/look`, {})
}

/** The change between two commits of a loop: a round's, or the one an approval brings in. */
export async function readGoalLoopDiff(
  projectId: string,
  { from, commit }: GoalLoopDiffRef,
): Promise<GitDiffSummary> {
  const { data } = await getGitBranchDiffSummary({
    path: { projectId },
    body: { baseRef: from, headRef: commit, includePatch: true },
    throwOnError: true,
  })
  return data
}
