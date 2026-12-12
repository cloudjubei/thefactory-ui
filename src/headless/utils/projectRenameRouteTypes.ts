import type { ProjectRenameRecord } from 'thefactory-tools/types'

/** What a route naming projects does: shows, waits for the rename map, or moves to the new ids. */
export type ProjectRenameRoute =
  | { kind: 'show' }
  | { kind: 'wait' }
  | { kind: 'redirect'; to: string }

/** What is known when a route is read: the listed projects and the finished renames. */
export type ProjectRenameRouteState = {
  projectsLoaded: boolean
  renamesLoaded: boolean
  knownIds: ReadonlySet<string>
  renames: readonly ProjectRenameRecord[]
}
