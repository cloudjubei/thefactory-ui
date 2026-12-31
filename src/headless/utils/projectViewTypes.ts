import type { ShellTabProjectFlags } from './shellNav'

/**
 * How a project is shown: `dev` is everything, `template` is what someone who
 * made it from a template sees — the tabs the template's developer picked, and
 * the work of its runs on the App tab.
 */
export type ProjectView = 'dev' | 'template'

/** The project metadata that decides which views it has and what the template view shows. */
export type ProjectViewFlags =
  | (NonNullable<ShellTabProjectFlags> & {
      isTemplate?: unknown
      templateProvenance?: unknown
      templateTabs?: unknown
    })
  | null
  | undefined

/** Where a project's view can be chosen: the switch at the top of the sidebar, or Full view in its Settings. */
export type ProjectViewChoice = 'switch' | 'setting'
