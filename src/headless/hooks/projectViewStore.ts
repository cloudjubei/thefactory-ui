import { readProjectView } from '../utils/projectView'
import type { ProjectView } from '../utils/projectViewTypes'
import { PROJECT_VIEW_STORAGE_PREFIX } from '../utils/projectStorageKeysConstants'
import type { SyncKVStorage } from './useStorageBackedState'

/**
 * The view the person picked for each project, kept on this device like the
 * other per-project preferences. A pick is told to every mounted reader at
 * once, so the whole screen changes together.
 */

let version = 0
const listeners = new Set<() => void>()

const keyOf = (projectId: string): string => `${PROJECT_VIEW_STORAGE_PREFIX}${projectId}`

export function pickedProjectView(
  storage: SyncKVStorage | undefined,
  projectId: string,
): ProjectView | undefined {
  try {
    return readProjectView(storage?.get(keyOf(projectId)))
  } catch {
    return undefined
  }
}

export function pickProjectView(
  storage: SyncKVStorage | undefined,
  projectId: string,
  view: ProjectView,
): void {
  try {
    storage?.set(keyOf(projectId), view)
  } catch {
    return
  }
  version += 1
  for (const listener of listeners) listener()
}

export function subscribeProjectViews(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** Changes with every pick; what `useSyncExternalStore` compares. */
export function projectViewsVersion(): number {
  return version
}
