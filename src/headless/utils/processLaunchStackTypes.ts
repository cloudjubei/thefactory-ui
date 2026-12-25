import type { ProjectAppDeclaration, UiStackSetting } from 'thefactory-tools/types'

/** What of a project says how its product is served. */
export type ProcessLaunchStackProject = {
  mainGroupId?: string | null
  metadata?: ProjectAppDeclaration & { serveStack?: UiStackSetting }
}

/** What of a group says how its projects are served. */
export type ProcessLaunchStackGroup = { id: string; serveStack?: UiStackSetting }
