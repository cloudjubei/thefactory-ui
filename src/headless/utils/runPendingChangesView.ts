import { PROCESS_RUN_TERMINAL_STATUSES } from 'thefactory-tools/constants'
import type { ProcessRun, ProcessRunPendingChange } from 'thefactory-tools/types'
import {
  processRunChangesBuiltSince,
  processRunChangesStartRefusal,
  processStepLabel,
} from 'thefactory-tools/utils'
import {
  RUN_PENDING_CHANGES_START_HINT,
  RUN_PENDING_CHANGE_ADDED,
  RUN_PENDING_CHANGE_MAYBE_MET,
  RUN_PENDING_CHANGE_RERUN,
  RUN_PENDING_CHANGE_REWORKED,
} from './runPendingChangesViewConstants'
import { runStoryRef } from './runStoryRef'
import type { RunPendingChangeItem, RunPendingChangesView } from './runPendingChangesViewTypes'

function pendingChangeItem(
  run: ProcessRun,
  change: ProcessRunPendingChange,
  builtSince: string | undefined,
): RunPendingChangeItem {
  const { id } = change
  const summary = builtSince
    ? `${change.summary} ${RUN_PENDING_CHANGE_MAYBE_MET(builtSince)}`
    : change.summary
  if (change.kind === 'step-rerun') {
    return {
      id,
      dependency: undefined,
      name: RUN_PENDING_CHANGE_RERUN(change.title),
      kindWord: undefined,
      summary,
    }
  }
  return {
    id,
    dependency: runStoryRef(run, change.featureId),
    name: change.title,
    kindWord:
      change.kind === 'feature-added' ? RUN_PENDING_CHANGE_ADDED : RUN_PENDING_CHANGE_REWORKED,
    summary,
  }
}

/**
 * The changes waiting on a run as its pipeline shows them: each by feature and
 * kind, or a step re-run by its step — a rework the run changed its branch
 * after saying it may already be met — and the one button that starts exactly
 * those — or why it cannot yet.
 * `undefined` when nothing waits or the run has ended.
 */
export function runPendingChangesView(run: ProcessRun): RunPendingChangesView | undefined {
  const waiting = run.pendingChanges ?? []
  if (waiting.length === 0 || PROCESS_RUN_TERMINAL_STATUSES.includes(run.status)) return undefined
  const refusal = processRunChangesStartRefusal(run)
  const builtSince = new Map(
    processRunChangesBuiltSince(run).map((b) => [
      b.change.id,
      processStepLabel(run.plan, b.stepId),
    ]),
  )
  const one = waiting.length === 1
  return {
    headline: `${waiting.length} change${one ? '' : 's'} waiting to start`,
    items: waiting.map((change) => pendingChangeItem(run, change, builtSince.get(change.id))),
    changeIds: waiting.map((c) => c.id),
    startLabel: one ? 'Start work on this change' : `Start work on ${waiting.length} changes`,
    canStart: refusal === undefined,
    hint: refusal ?? RUN_PENDING_CHANGES_START_HINT,
  }
}
