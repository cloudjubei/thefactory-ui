import { PROCESS_HAND_FINISH_COMMIT } from 'thefactory-tools/constants'

import type { ProcessRunWithPause } from './processAgentPauseTypes'
import {
  PROCESS_HAND_FINISH_COPY,
  PROCESS_HAND_FINISH_WHOLE_PREFIX,
} from './processHandFinishViewConstants'
import type {
  ProcessHandFinishDraft,
  ProcessHandFinishView,
  ProcessHandFinishWhole,
} from './processHandFinishViewTypes'

/**
 * The "Finished it myself" offer at a run's stop: the later steps its view
 * lists, starting on the nearest one, and on the work branch's tip. At a
 * nested run's stop that `whole` — the run it is part of — stands stopped on,
 * the whole run's later steps too. None when neither lists a later step. Pure.
 */
export function processHandFinishView(
  run: Pick<
    ProcessRunWithPause,
    'id' | 'status' | 'park' | 'plan' | 'handFinishTargets' | 'workBranchTip'
  >,
  whole?: Pick<ProcessRunWithPause, 'status' | 'park' | 'plan' | 'handFinishTargets'>,
): ProcessHandFinishView | undefined {
  const targets = run.handFinishTargets ?? []
  const stepId = run.status === 'parked' ? run.park?.stepId : undefined
  const ofWhole = whole ? processHandFinishWhole(run.id, whole) : undefined
  const start = targets[0] ?? ofWhole?.targets[0]
  if (!stepId || !start) return undefined
  return {
    stepName: run.plan.steps.find((s) => s.id === stepId)?.name ?? stepId,
    targets,
    commit: run.workBranchTip ?? '',
    toStepId: start.stepId,
    ...(ofWhole ? { whole: ofWhole } : {}),
  }
}

function processHandFinishWhole(
  runId: string,
  whole: Pick<ProcessRunWithPause, 'status' | 'park' | 'plan' | 'handFinishTargets'>,
): ProcessHandFinishWhole | undefined {
  const park = whole.status === 'parked' ? whole.park : undefined
  const targets = whole.handFinishTargets ?? []
  if (!park?.stepId || park.childRunId !== runId || targets.length === 0) return undefined
  return {
    stepName: whole.plan.steps.find((s) => s.id === park.stepId)?.name ?? park.stepId,
    targets,
    ...(park.parkedAt !== undefined ? { parkedAt: park.parkedAt } : {}),
  }
}

/** What the "Finished it myself" form starts from: the tip, on this run's nearest step, else the whole run's. Pure. */
export function processHandFinishStart(view: ProcessHandFinishView): ProcessHandFinishDraft {
  return {
    commit: view.commit,
    toStepId: view.toStepId,
    ...(view.targets.length === 0 && view.whole ? { whole: true } : {}),
  }
}

/** A step's value in the "Move on to" list, a whole-run step's apart from this run's of the same id. Pure. */
export function processHandFinishPickValue(
  pick: Pick<ProcessHandFinishDraft, 'toStepId' | 'whole'>,
): string {
  return pick.whole ? `${PROCESS_HAND_FINISH_WHOLE_PREFIX}${pick.toStepId}` : pick.toStepId
}

/** The step a "Move on to" value names, and whether it is the whole run's. Pure. */
export function processHandFinishPick(
  value: string,
): Pick<ProcessHandFinishDraft, 'toStepId' | 'whole'> {
  return value.startsWith(PROCESS_HAND_FINISH_WHOLE_PREFIX)
    ? { toStepId: value.slice(PROCESS_HAND_FINISH_WHOLE_PREFIX.length), whole: true }
    : { toStepId: value }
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
 * done at the commit — for a whole-run step, the whole run's step holding this
 * one — the step moved to, and how many between are skipped. Pure.
 */
export function processHandFinishConfirm(
  view: ProcessHandFinishView,
  draft: Pick<ProcessHandFinishDraft, 'commit' | 'toStepId' | 'whole'>,
): string {
  const of = draft.whole && view.whole ? view.whole : view
  const at = of.targets.findIndex((t) => t.stepId === draft.toStepId)
  const target = of.targets[at]?.label ?? draft.toStepId
  return PROCESS_HAND_FINISH_COPY.confirm(of.stepName, draft.commit.trim(), target, Math.max(at, 0))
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
