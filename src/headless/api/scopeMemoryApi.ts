import type { ScopeMemory, ScopeMemoryEdit, WorkQueueScope } from 'thefactory-tools/types'

import type { ScopeMemorySaveAnswer } from '../utils/scopeMemoryTypes'
import { errorBodyField, errorStatus } from './errorMessage'
import {
  getGroupScopeMemory,
  getOverseerScopeMemory,
  getProjectScopeMemory,
  setGroupScopeMemory,
  setOverseerScopeMemory,
  setProjectScopeMemory,
} from './generated'

/** A scope's memory: what runs there keep in mind; empty when it has none. */
export async function readScopeMemory(scope: WorkQueueScope): Promise<ScopeMemory> {
  const { data } =
    scope.kind === 'project'
      ? await getProjectScopeMemory({ path: { projectId: scope.projectId }, throwOnError: true })
      : scope.kind === 'group'
        ? await getGroupScopeMemory({ path: { groupId: scope.groupId }, throwOnError: true })
        : await getOverseerScopeMemory({ throwOnError: true })
  return data as ScopeMemory
}

/**
 * Put the person's whole memory in place of a scope's, made against the
 * version they read. Refused as stale (409), the answer is the memory as it is
 * now, to make the edit again on; any other refusal throws.
 */
export async function saveScopeMemory(
  scope: WorkQueueScope,
  edit: ScopeMemoryEdit,
): Promise<ScopeMemorySaveAnswer> {
  try {
    const { data } =
      scope.kind === 'project'
        ? await setProjectScopeMemory({
            path: { projectId: scope.projectId },
            body: edit,
            throwOnError: true,
          })
        : scope.kind === 'group'
          ? await setGroupScopeMemory({
              path: { groupId: scope.groupId },
              body: edit,
              throwOnError: true,
            })
          : await setOverseerScopeMemory({ body: edit, throwOnError: true })
    return { kind: 'saved', memory: data as ScopeMemory }
  } catch (err) {
    const memory = errorBodyField(err, 'memory')
    if (errorStatus(err) === 409 && memory)
      return { kind: 'conflict', memory: memory as ScopeMemory }
    throw err
  }
}
