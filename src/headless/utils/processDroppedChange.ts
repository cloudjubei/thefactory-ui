import type { ProcessRun } from 'thefactory-tools/types'
import { processDroppedChangeAcceptedRows } from 'thefactory-tools/utils'

import {
  PROCESS_DROPPED_CHANGE_BASE_FALLBACK,
  PROCESS_DROPPED_CHANGE_BY_AGENT,
  PROCESS_DROPPED_CHANGE_KEPT,
  PROCESS_DROPPED_CHANGE_WHO,
} from './processDroppedChangeConstants'
import type { ProcessDroppedChangeGroup } from './processDroppedChangeTypes'

/**
 * One group per merge into the run's work branch accepted dropping changes,
 * oldest first: what it dropped, the reason once, and each file with the side
 * it kept. Pure.
 */
export function processDroppedChangeGroups(
  run: Partial<Pick<ProcessRun, 'projectId' | 'droppedChangesAccepted' | 'workBranch'>>,
): ProcessDroppedChangeGroup[] {
  const baseRef = run.workBranch?.baseRef ?? PROCESS_DROPPED_CHANGE_BASE_FALLBACK
  return processDroppedChangeAcceptedRows(run, PROCESS_DROPPED_CHANGE_WHO).map((row) => ({
    key: row.key,
    ...(run.projectId ? { projectId: run.projectId } : {}),
    mergeSha: row.mergeSha,
    summary: row.summary,
    reason: row.decidedBy === 'agent' ? PROCESS_DROPPED_CHANGE_BY_AGENT(row.note) : row.note,
    files: row.files.map((f) => ({
      path: f.path,
      kept: PROCESS_DROPPED_CHANGE_KEPT(f.kept, baseRef),
    })),
  }))
}
