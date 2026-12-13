import type {
  ProcessManagerSettings,
  ProcessManagerSettingsInput,
  WorkQueueScope,
} from 'thefactory-tools/types'

import type { ScopeManagerDefaults } from '../utils/scopeManagerDefaultsTypes'
import {
  getGroupManagerDefaults,
  getOverseerManagerDefaults,
  getProjectManagerDefaults,
  setGroupManagerDefaults,
  setOverseerManagerDefaults,
  setProjectManagerDefaults,
} from './generated'

/** The manager settings a launch in the scope starts from: its own, the Overseer's, then the built-in ones. */
export async function readEffectiveManagerDefaults(
  scope: WorkQueueScope,
): Promise<ProcessManagerSettings> {
  const { data } =
    scope.kind === 'project'
      ? await getProjectManagerDefaults({
          path: { projectId: scope.projectId },
          throwOnError: true,
        })
      : scope.kind === 'group'
        ? await getGroupManagerDefaults({ path: { groupId: scope.groupId }, throwOnError: true })
        : await getOverseerManagerDefaults({ throwOnError: true })
  return data.effective as ProcessManagerSettings
}

/** A scope's own manager defaults and the ones that apply there. */
export async function readScopeManagerDefaults(
  scope: WorkQueueScope,
): Promise<ScopeManagerDefaults> {
  const { data } =
    scope.kind === 'project'
      ? await getProjectManagerDefaults({
          path: { projectId: scope.projectId },
          throwOnError: true,
        })
      : scope.kind === 'group'
        ? await getGroupManagerDefaults({ path: { groupId: scope.groupId }, throwOnError: true })
        : await getOverseerManagerDefaults({ throwOnError: true })
  return data as ScopeManagerDefaults
}

/** Put `own` in place of a scope's own manager defaults, empty clearing them; the answer is what applies now. */
export async function saveScopeManagerDefaults(
  scope: WorkQueueScope,
  own: ProcessManagerSettingsInput,
): Promise<ScopeManagerDefaults> {
  const { data } =
    scope.kind === 'project'
      ? await setProjectManagerDefaults({
          path: { projectId: scope.projectId },
          body: own,
          throwOnError: true,
        })
      : scope.kind === 'group'
        ? await setGroupManagerDefaults({
            path: { groupId: scope.groupId },
            body: own,
            throwOnError: true,
          })
        : await setOverseerManagerDefaults({ body: own, throwOnError: true })
  return data as ScopeManagerDefaults
}
