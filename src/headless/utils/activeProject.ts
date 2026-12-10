import type { ActiveProjectSelection } from './activeProjectTypes'
import type { ProjectRename } from './projectRenameKeysTypes'

type DatedProject = { id: string; updatedAt?: string; createdAt?: string }

function pickMostRecent<P extends DatedProject>(projects: readonly P[]): P | undefined {
  return [...projects].sort((a, b) => {
    const at = new Date(a.updatedAt ?? a.createdAt ?? 0).getTime()
    const bt = new Date(b.updatedAt ?? b.createdAt ?? 0).getTime()
    return bt - at
  })[0]
}

/**
 * The active project once the list is known: the missing one as soon as it is listed again,
 * else the current one while it is still a project, otherwise the most recently updated.
 * Read against the CURRENT selection, never one captured earlier, so a project chosen in the
 * same commit (a deep link) is not replaced by the fallback.
 */
export function resolveActiveProjectSelection(
  selection: ActiveProjectSelection,
  projects: readonly DatedProject[],
): ActiveProjectSelection {
  const listed = (id: string | undefined) => !!id && projects.some((p) => p.id === id)
  if (selection.missingId && listed(selection.missingId)) return { id: selection.missingId }
  if (listed(selection.id)) return selection
  const missingId = selection.missingId ?? selection.id
  const id = pickMostRecent(projects)?.id
  if (id === selection.id && missingId === selection.missingId) return selection
  return missingId ? { id, missingId } : { id }
}

/** The selection with a renamed project under its new id, whether shown or waited for. */
export function renameActiveProjectSelection(
  selection: ActiveProjectSelection,
  rename: ProjectRename,
): ActiveProjectSelection {
  const move = (id: string | undefined) => (id === rename.fromId ? rename.toId : id)
  if (selection.id !== rename.fromId && selection.missingId !== rename.fromId) return selection
  return selection.missingId
    ? { id: move(selection.id), missingId: move(selection.missingId) }
    : { id: move(selection.id) }
}
