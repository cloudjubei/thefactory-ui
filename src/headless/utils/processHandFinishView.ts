import { PROCESS_HAND_FINISH_COMMIT } from 'thefactory-tools/constants'

import type { ProcessRunWithPause } from './processAgentPauseTypes'
import { PROCESS_HAND_FINISH_COPY } from './processHandFinishViewConstants'
import type { ProcessHandFinishDraft, ProcessHandFinishView } from './processHandFinishViewTypes'

/**
 * The "Finished it myself" offer at a run's stop: the later steps its view
 * lists, starting on the nearest one, and on the work branch's tip. None for a
 * run its view lists no later step for. Pure.
 */
export function processHandFinishView(
  run: Pick<
    ProcessRunWithPause,
    'status' | 'park' | 'plan' | 'handFinishTargets' | 'workBranchTip'
  >,
): ProcessHandFinishView | undefined {
  const targets = run.handFinishTargets ?? []
  const stepId = run.status === 'parked' ? run.park?.stepId : undefined
  const start = targets[0]
  if (!stepId || !start) return undefined
  return {
    stepName: run.plan.steps.find((s) => s.id === stepId)?.name ?? stepId,
    targets,
    commit: run.workBranchTip ?? '',
    toStepId: start.stepId,
  }
}

/** Why a "Finished it myself" draft cannot be sent: a commit that is no hash. `undefined` when it can. Pure. */
export function processHandFinishProblem(
  draft: Pick<ProcessHandFinishDraft, 'commit'>,
): string | undefined {
  return PROCESS_HAND_FINISH_COMMIT.test(draft.commit.trim())
    ? undefined
    : PROCESS_HAND_FINISH_COPY.badCommit
}

/**
 * What the confirm before a "Finished it myself" is sent asks: the step marked
 * done at the commit, the step moved to, and how many between are skipped. Pure.
 */
export function processHandFinishConfirm(
  view: ProcessHandFinishView,
  draft: Pick<ProcessHandFinishDraft, 'commit' | 'toStepId'>,
): string {
  const at = view.targets.findIndex((t) => t.stepId === draft.toStepId)
  const target = view.targets[at]?.label ?? draft.toStepId
  return PROCESS_HAND_FINISH_COPY.confirm(
    view.stepName,
    draft.commit.trim(),
    target,
    Math.max(at, 0),
  )
}

/**
 * A "Finished it myself" draft once the work branch's tip moved from
 * `offered` to `tip`: its commit follows the tip while the person left it as
 * offered; one they typed is kept. The same draft when the tip did not move. Pure.
 */
export function processHandFinishFollowTip(
  draft: ProcessHandFinishDraft,
  offered: string,
  tip: string,
): ProcessHandFinishDraft {
  if (tip === offered || draft.commit.trim() !== offered) return draft
  return { ...draft, commit: tip }
}
