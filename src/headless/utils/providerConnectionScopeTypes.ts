import type { ProviderConnectionScope } from 'thefactory-tools/types'

export type { ProviderConnectionScope }

/** The group or project a connection is looked at or picked from. */
export type ConnectionUsedIn = { groupId: string } | { projectId: string }

/** A group as a connection's Used by sees it. */
export type ConnectionScopeGroup = { id: string; title: string; type?: string }

/** A project as a connection's Used by sees it. */
export type ConnectionScopeProject = { id: string; title: string; mainGroupId?: string | null }

/** The groups and projects a connection's Used by can name, in the order they are shown. */
export type ConnectionScopeNames = {
  groups: readonly ConnectionScopeGroup[]
  projects: readonly ConnectionScopeProject[]
}

/** Where a connection is used, in a word. */
export type ConnectionScopeKind = 'everywhere' | 'some' | 'nowhere'

/** One heading of Settings → Connections and the connections under it. */
export type ConnectionScopeSection<C> = {
  key: string
  kind: 'everywhere' | 'group' | 'project' | 'nowhere'
  title: string
  connections: C[]
}

/** A Used by being edited: everywhere, or the groups and projects chosen. */
export type UsedByDraft = {
  everywhere: boolean
  groupIds: string[]
  projectIds: string[]
}

/** One group or project the Used by editor offers. */
export type UsedByOption = {
  kind: 'group' | 'project'
  id: string
  label: string
  on: boolean
}

/** A row that may carry a scope, read without trusting its shape. */
export type ConnectionWithScope = { id: string; scope?: unknown }

/** A Used by as stored: `null` clears it, so the connection is used everywhere. */
export type ConnectionScopeChange = ProviderConnectionScope | null

/** How the Used by editor offers groups and projects. */
export type UsedByLayout = 'pills' | 'list'
