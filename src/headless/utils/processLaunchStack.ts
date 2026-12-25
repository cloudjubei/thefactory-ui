import type { UiStackSetting } from 'thefactory-tools/types'
import { declaredProjectAppDir } from 'thefactory-tools/utils'
import { resolveProjectServeStack } from 'thefactory-tools/validations'

import type { ProcessLaunchStackGroup, ProcessLaunchStackProject } from './processLaunchStackTypes'

/**
 * The serve stack a project's run is served from, resolved as the backend resolves it
 * (`resolveProjectServeStack`): its own, else its Overseer App alone, else its main group's.
 * Pure.
 */
export function processLaunchStack(
  project: ProcessLaunchStackProject | undefined,
  groups: readonly ProcessLaunchStackGroup[] | undefined,
): UiStackSetting | undefined {
  return resolveProjectServeStack(
    project?.metadata?.serveStack,
    groups?.find((group) => group.id === project?.mainGroupId)?.serveStack,
    declaredProjectAppDir(project?.metadata),
  )
}
