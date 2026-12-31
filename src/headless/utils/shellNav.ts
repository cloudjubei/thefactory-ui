import { projectIsUiApp, templateTabsOf } from 'thefactory-tools/utils'

import type { ProjectView, ProjectViewFlags } from './projectViewTypes'

/**
 * Shell navigation model — the structural source of truth shared between the
 * web `Sidebar` (and its responsive drawer) and the native `NavDrawer`. Pure
 * data + helpers, no JSX: `icon` is a key string that each presentation peer
 * maps to its own platform icon component.
 */

/** Icon identifiers — each consumer maps these to its own icon component. */
export type NavIconKey =
  | 'home'
  | 'loop'
  | 'search'
  | 'files'
  | 'design'
  | 'notes'
  | 'knowledge'
  | 'chat'
  | 'git'
  | 'tests'
  | 'live-data'
  | 'timeline'
  | 'tools'
  | 'settings'
  | 'app'
  | 'processes'
  | 'stories'
  | 'tickets'
  | 'deployment'

/** Per-project shell surface keys. Map to URL segments `/projects/:id/{key}`. */
export type ShellTabKey =
  | 'stories'
  | 'loop'
  | 'deployment'
  | 'search'
  | 'files'
  | 'design'
  | 'notes'
  | 'knowledge'
  | 'chat'
  | 'git'
  | 'tests'
  | 'live-data'
  | 'timeline'
  | 'tools'
  | 'processes'
  | 'settings'
  | 'app'

export type ShellTabDef = {
  key: ShellTabKey
  label: string
  icon: NavIconKey
  /** Routable but not surfaced in the sidebar/drawer (parity with desktop). */
  hiddenInSidebar?: boolean
}

/**
 * Per-project shell surfaces. `stories` keeps its key for existing links even
 * though it is labelled "Home". Order/labels mirror `overseer-local`'s
 * `NAV_ITEMS` 1:1.
 */
export const SHELL_TAB_DEFS: readonly ShellTabDef[] = [
  { key: 'app', label: 'App', icon: 'app' },
  { key: 'stories', label: 'Home', icon: 'home' },
  { key: 'loop', label: 'Loop', icon: 'loop' },
  { key: 'deployment', label: 'Deployment', icon: 'deployment' },
  { key: 'search', label: 'Search', icon: 'search' },
  { key: 'files', label: 'Files', icon: 'files' },
  { key: 'design', label: 'Design', icon: 'design' },
  { key: 'notes', label: 'Notes', icon: 'notes' },
  { key: 'knowledge', label: 'Knowledge', icon: 'knowledge' },
  { key: 'chat', label: 'Chat', icon: 'chat' },
  { key: 'git', label: 'Git', icon: 'git' },
  { key: 'tests', label: 'Tests', icon: 'tests' },
  { key: 'live-data', label: 'Live Data', icon: 'live-data' },
  { key: 'timeline', label: 'Timeline', icon: 'timeline' },
  { key: 'tools', label: 'Tools', icon: 'tools' },
  { key: 'processes', label: 'Processes', icon: 'processes' },
  { key: 'settings', label: 'Settings', icon: 'settings' },
]

export function isShellTabKey(v: string | undefined): v is ShellTabKey {
  return SHELL_TAB_DEFS.some((t) => t.key === v)
}

/** The project metadata flags that decide which per-project tabs exist. */
export type ShellTabProjectFlags = { hasApp?: unknown; isUiApp?: unknown } | undefined

/**
 * Whether a project has this tab: App only when it declares an app (`hasApp`),
 * Design unless it says it has no user interface (`isUiApp: false`), every
 * other tab always.
 */
export function projectHasShellTab(
  tab: ShellTabKey,
  metadata: ShellTabProjectFlags | null,
): boolean {
  if (tab === 'app') return metadata?.hasApp === true
  if (tab === 'design') return projectIsUiApp(metadata ?? undefined)
  return true
}

/**
 * Whether a project's tab is shown in this view: Dev shows every tab the
 * project has, Template only those among the ones its template's developer
 * picked.
 */
export function projectShowsShellTab(
  tab: ShellTabKey,
  metadata: ProjectViewFlags,
  view: ProjectView,
): boolean {
  if (!projectHasShellTab(tab, metadata)) return false
  return view === 'dev' || (templateTabsOf(metadata) as string[]).includes(tab)
}

/**
 * The tab to open in a project: the one asked for if this view shows it, else
 * Home — in the Template view App, or the first tab shown while the project
 * has no app.
 */
export function shellTabForProject(
  tab: ShellTabKey,
  metadata: ProjectViewFlags,
  view: ProjectView,
): ShellTabKey {
  if (projectShowsShellTab(tab, metadata, view)) return tab
  if (view === 'dev') return 'stories'
  return (
    SHELL_TAB_DEFS.find(({ key }) => projectShowsShellTab(key, metadata, view))?.key ?? 'settings'
  )
}

/** Where a project's tab lives, the same on every client; a tab's own pages (a file, a branch) hang under it. */
export function projectTabBase(tab: ShellTabKey, projectId: string): string {
  return `/projects/${encodeURIComponent(projectId)}/${tab}`
}

/**
 * The Assistant: the first nav item in every scope — a project's, a group's, or
 * none — above the scope's own tabs. Its page lists the Assistant's
 * conversations, which belong to no project.
 */
export const ASSISTANT_NAV_DEF = {
  key: 'assistant',
  label: 'Assistant',
  icon: 'chat',
} as const satisfies {
  key: string
  label: string
  icon: NavIconKey
}

/** Per-group shell surface keys. Map to URL segments `/groups/:id/{key}`. */
export type GroupTabKey =
  | 'home'
  | 'stories'
  | 'deployment'
  | 'tickets'
  | 'search'
  | 'notes'
  | 'chat'
  | 'tools'
  | 'processes'
  | 'settings'

export type GroupTabDef = {
  key: GroupTabKey
  label: string
  icon: NavIconKey
  /** Routable but not listed among the group's tabs — like a project's Settings, the footer row reaches it. */
  hiddenInSidebar?: boolean
}

/**
 * Per-group shell surfaces. Its Stories are its group stories — a feature
 * across several of its projects, one story each — its Tickets what Jira holds
 * for it, and its Processes the group runs that carry them out. Search covers
 * every one of its projects at once. Files, Git and Knowledge stay each
 * project's own: a group has no such tabs.
 */
export const GROUP_TAB_DEFS: readonly GroupTabDef[] = [
  { key: 'home', label: 'Home', icon: 'home' },
  { key: 'stories', label: 'Stories', icon: 'stories' },
  { key: 'deployment', label: 'Deployment', icon: 'deployment' },
  { key: 'tickets', label: 'Tickets', icon: 'tickets' },
  { key: 'search', label: 'Search', icon: 'search' },
  { key: 'notes', label: 'Notes', icon: 'notes' },
  { key: 'chat', label: 'Chat', icon: 'chat' },
  { key: 'tools', label: 'Tools', icon: 'tools' },
  { key: 'processes', label: 'Processes', icon: 'processes' },
  { key: 'settings', label: 'Settings', icon: 'settings', hiddenInSidebar: true },
]

/** What a group holds that decides which of its tabs exist. */
export type GroupTabFlags = { ticketConnection?: unknown } | undefined

/** Whether a group has this tab: Tickets only when it is bound to a ticket connection, every other tab always. */
export function groupShowsTab(tab: GroupTabKey, group: GroupTabFlags): boolean {
  if (tab === 'tickets') return group?.ticketConnection != null
  return true
}

/** The tab to land on in a group: the one asked for if the group has it, else Home. */
export function groupTabForGroup(tab: GroupTabKey, group: GroupTabFlags): GroupTabKey {
  return groupShowsTab(tab, group) ? tab : 'home'
}

export function isGroupTabKey(v: string | undefined): v is GroupTabKey {
  return GROUP_TAB_DEFS.some((t) => t.key === v)
}

/** The surfaces a project and a group both have, under the same key. */
const SHARED_TAB_KEYS = [
  'deployment',
  'search',
  'notes',
  'chat',
  'tools',
  'processes',
  'settings',
] as const satisfies readonly (ShellTabKey & GroupTabKey)[]

function isSharedTabKey(tab: string | undefined): tab is (typeof SHARED_TAB_KEYS)[number] {
  return (SHARED_TAB_KEYS as readonly string[]).includes(tab ?? '')
}

/**
 * Map a project tab to its closest group equivalent — used when switching
 * from a project to a group. Surfaces a group has too carry over; everything
 * else falls back to `home`.
 */
export function projectTabToGroupTab(tab: ShellTabKey | undefined): GroupTabKey {
  return isSharedTabKey(tab) ? tab : 'home'
}

/**
 * Map a group tab to its closest project equivalent — used when switching
 * from a group to a project. `home` becomes the project landing page
 * (`stories`); surfaces a project has too carry over verbatim.
 */
export function groupTabToProjectTab(tab: GroupTabKey | undefined): ShellTabKey {
  return isSharedTabKey(tab) ? tab : 'stories'
}

/** Minimal structural shape of a project for nav grouping. */
export type NavProjectLike = { id: string }

/** Minimal structural shape of a projects-group for nav grouping. */
export type NavGroupLike = {
  id: string
  type?: string
  projects: string[]
  active?: boolean
}

export type SplitGroupsAndProjects<G, P> = {
  /** Active non-SCOPE groups — the only groups that "own" projects. */
  mainGroups: G[]
  /** All active groups (MAIN + SCOPE), in input order. */
  allGroups: G[]
  /** Active projects not claimed by any MAIN group. */
  ungroupedProjects: P[]
}

/**
 * Split groups + projects into the sidebar's three buckets. Groups are
 * filtered to active here; `projects` should already be filtered to active by
 * the caller. SCOPE groups are flat selectable rows and never take a project
 * out of the ungrouped bucket — only MAIN groups own projects.
 */
export function splitGroupsAndProjects<G extends NavGroupLike, P extends NavProjectLike>(
  groups: readonly G[],
  projects: readonly P[],
): SplitGroupsAndProjects<G, P> {
  const allGroups = groups.filter((g) => g.active !== false)
  const mainGroups = allGroups.filter((g) => g.type !== 'SCOPE')
  const grouped = new Set<string>()
  for (const g of mainGroups) for (const id of g.projects) grouped.add(id)
  const ungroupedProjects = projects.filter((p) => !grouped.has(p.id))
  return { mainGroups, allGroups, ungroupedProjects }
}
