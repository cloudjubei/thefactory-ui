import type { ProcessRun } from 'thefactory-tools/types'

import { GROUP_EVIDENCE_HOME_PREFIX } from './evidenceHomeConstants'

/**
 * The evidence store a run files into, as one key: its checkout project's id,
 * or — for a group's run working in no checkout — its group's under
 * {@link GROUP_EVIDENCE_HOME_PREFIX}, which no project id can carry. Pure.
 */
export function evidenceHomeOf(run: Pick<ProcessRun, 'scope' | 'projectId'>): string {
  if (run.projectId) return run.projectId
  return run.scope.kind === 'group'
    ? `${GROUP_EVIDENCE_HOME_PREFIX}${run.scope.groupId}`
    : run.scope.projectId
}

/** The group a store key names, or `undefined` for a project's. Pure. */
export function groupOfEvidenceHome(home: string): string | undefined {
  return home.startsWith(GROUP_EVIDENCE_HOME_PREFIX)
    ? home.slice(GROUP_EVIDENCE_HOME_PREFIX.length) || undefined
    : undefined
}
