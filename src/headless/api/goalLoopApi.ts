import type { GoalLoopAnswer } from 'thefactory-tools/types'
import type {
  GoalLoopAgentsBody,
  GoalLoopBudgetBody,
  GoalLoopDecidedBody,
  GoalLoopDiffRef,
  GoalLoopSignOffBody,
  GoalLoopStartBody,
  GoalLoopTryAgainBody,
} from '../utils/goalLoopViewTypes'
import {
  getGitBranchDiffSummary,
  getGoalLoop,
  goOnGoalLoop as postGoOn,
  noteGoalLoopLooked,
  raiseGoalLoopBudget as postBudget,
  reviveGoalLoop as postRevive,
  setGoalLoopAgents as postAgents,
  signOffGoalLoop as postSignOff,
  startGoalLoop as postStart,
  stopGoalLoop as postStop,
  tryGoalLoopAgentAgain as postTryAgain,
} from './generated/sdk.gen'
import type { GitDiffSummary } from './generated/types.gen'

/** A project's approved goals and its loop. */
export async function readGoalLoop(projectId: string): Promise<GoalLoopAnswer> {
  const { data } = await getGoalLoop({ path: { projectId }, throwOnError: true })
  return data
}

/** Start a loop on an approved goal; one loop runs at a time over the whole Overseer. */
export async function startGoalLoop(body: GoalLoopStartBody): Promise<GoalLoopAnswer> {
  const { data } = await postStart({ body, throwOnError: true })
  return data
}

/** Stop a loop: the round in progress is dropped, everything kept stays. */
export async function stopGoalLoop(
  loopId: string,
  body: GoalLoopDecidedBody,
): Promise<GoalLoopAnswer> {
  const { data } = await postStop({ path: { loopId }, body, throwOnError: true })
  return data
}

/** Start an ended loop again from its last kept commit. */
export async function reviveGoalLoop(
  loopId: string,
  body: GoalLoopDecidedBody,
): Promise<GoalLoopAnswer> {
  const { data } = await postRevive({ path: { loopId }, body, throwOnError: true })
  return data
}

/** Go on after a fault of the host, or without changes that no longer hold. */
export async function goOnGoalLoop(
  loopId: string,
  body: GoalLoopDecidedBody,
): Promise<GoalLoopAnswer> {
  const { data } = await postGoOn({ path: { loopId }, body, throwOnError: true })
  return data
}

/** Raise the budget by some dollars; a loop that waited for it goes on once a round fits in it. */
export async function raiseGoalLoopBudget(
  loopId: string,
  body: GoalLoopBudgetBody,
): Promise<GoalLoopAnswer> {
  const { data } = await postBudget({ path: { loopId }, body, throwOnError: true })
  return data
}

/** Give a loop another list of agents; refused (409) once the list that was read is no longer its own. */
export async function saveGoalLoopAgents(
  loopId: string,
  body: GoalLoopAgentsBody,
): Promise<GoalLoopAnswer> {
  const { data } = await postAgents({ path: { loopId }, body, throwOnError: true })
  return data
}

/** Have one agent of a loop tried again before its time is up; the list and the others stay as they are. */
export async function tryGoalLoopAgentAgain(
  loopId: string,
  body: GoalLoopTryAgainBody,
): Promise<GoalLoopAnswer> {
  const { data } = await postTryAgain({ path: { loopId }, body, throwOnError: true })
  return data
}

/** Approve or reject what a loop kept; another commit than the measured one is refused (409). */
export async function signOffGoalLoop(
  loopId: string,
  body: GoalLoopSignOffBody,
): Promise<GoalLoopAnswer> {
  const { data } = await postSignOff({ path: { loopId }, body, throwOnError: true })
  return data
}

/** Note that the person has looked at the loop now. */
export async function lookAtGoalLoop(loopId: string): Promise<GoalLoopAnswer> {
  const { data } = await noteGoalLoopLooked({ path: { loopId }, throwOnError: true })
  return data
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
