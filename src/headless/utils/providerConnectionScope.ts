import type { ProviderConnectionUseContext } from 'thefactory-tools/types'
import { providerConnectionScopeRefusal, providerConnectionVisibleIn } from 'thefactory-tools/utils'
import type { ProviderOAuthActions } from './providerConnectionFormTypes'
import {
  CONNECTION_SCOPE_COPY,
  CONNECTION_SCOPE_LABEL_NAMES,
  CONNECTION_SCOPE_LABEL_SEPARATOR,
  CONNECTION_SCOPE_MAIN_GROUP_TYPE,
} from './providerConnectionScopeConstants'
import type {
  ConnectionScopeChange,
  ConnectionScopeKind,
  ConnectionScopeNames,
  ConnectionScopeSection,
  ConnectionUsedIn,
  ConnectionWithScope,
  ProviderConnectionScope,
  UsedByDraft,
  UsedByOption,
} from './providerConnectionScopeTypes'

function idsOf(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) return undefined
  return value.filter((id): id is string => typeof id === 'string')
}

/** A row's scope, read defensively: absent or malformed is everywhere. Pure. */
export function connectionScopeOf(
  connection: ConnectionWithScope,
): ProviderConnectionScope | undefined {
  const { scope } = connection
  if (typeof scope !== 'object' || scope === null || Array.isArray(scope)) return undefined
  const record = scope as Record<string, unknown>
  const groupIds = idsOf(record.groupIds)
  const projectIds = idsOf(record.projectIds)
  return { ...(groupIds ? { groupIds } : {}), ...(projectIds ? { projectIds } : {}) }
}

/** Where a scope reaches, in a word. Pure. */
export function connectionScopeKind(
  scope: ProviderConnectionScope | undefined,
): ConnectionScopeKind {
  if (!scope) return 'everywhere'
  return (scope.groupIds?.length ?? 0) + (scope.projectIds?.length ?? 0) > 0 ? 'some' : 'nowhere'
}

/** The group or project as the visibility rule sees it: a project's main group counts only when it is a MAIN group. Pure. */
export function connectionUseContext(
  usedIn: ConnectionUsedIn,
  names: ConnectionScopeNames,
): ProviderConnectionUseContext {
  if ('groupId' in usedIn) return { groupId: usedIn.groupId }
  const project = names.projects.find((p) => p.id === usedIn.projectId)
  const mainGroup = names.groups.find((g) => g.id === project?.mainGroupId)
  return {
    projectId: usedIn.projectId,
    ...(mainGroup?.type === CONNECTION_SCOPE_MAIN_GROUP_TYPE ? { mainGroupId: mainGroup.id } : {}),
  }
}

/** The connections a group or project may use; every one where neither is named. Pure. */
export function connectionsUsableIn<C extends ConnectionWithScope>(
  connections: readonly C[],
  usedIn: ConnectionUsedIn | undefined,
  names: ConnectionScopeNames,
): C[] {
  if (!usedIn) return [...connections]
  const context = connectionUseContext(usedIn, names)
  return connections.filter((c) =>
    providerConnectionVisibleIn({ scope: connectionScopeOf(c) }, context),
  )
}

function namedTitles(scope: ProviderConnectionScope, names: ConnectionScopeNames): string[] {
  const groupIds = scope.groupIds ?? []
  const projectIds = scope.projectIds ?? []
  return [
    ...names.groups.filter((g) => groupIds.includes(g.id)).map((g) => g.title),
    ...names.projects.filter((p) => projectIds.includes(p.id)).map((p) => p.title),
  ]
}

/** Who uses a connection, in a short line: Everywhere, Not used anywhere, or the names. Pure. */
export function connectionScopeLabel(
  scope: ProviderConnectionScope | undefined,
  names: ConnectionScopeNames,
): string {
  if (!scope) return CONNECTION_SCOPE_COPY.everywhere
  const titles = namedTitles(scope, names)
  if (titles.length === 0) return CONNECTION_SCOPE_COPY.nowhere
  const shown = titles.slice(0, CONNECTION_SCOPE_LABEL_NAMES).join(CONNECTION_SCOPE_LABEL_SEPARATOR)
  const rest = titles.length - CONNECTION_SCOPE_LABEL_NAMES
  return rest > 0 ? `${shown} +${rest}` : shown
}

/** Settings → Connections by who uses them: Everywhere, each group, each project, Not used anywhere. Pure. */
export function connectionScopeSections<C extends ConnectionWithScope>(
  connections: readonly C[],
  names: ConnectionScopeNames,
): ConnectionScopeSection<C>[] {
  const scoped = connections.map((connection) => ({
    connection,
    scope: connectionScopeOf(connection),
  }))
  const reaching = (kind: 'groupIds' | 'projectIds', id: string) =>
    scoped.filter(({ scope }) => scope?.[kind]?.includes(id)).map(({ connection }) => connection)
  const sections: ConnectionScopeSection<C>[] = [
    {
      key: 'everywhere',
      kind: 'everywhere',
      title: CONNECTION_SCOPE_COPY.everywhere,
      connections: scoped.filter(({ scope }) => !scope).map(({ connection }) => connection),
    },
    ...names.groups.map((g) => ({
      key: `group:${g.id}`,
      kind: 'group' as const,
      title: g.title,
      connections: reaching('groupIds', g.id),
    })),
    ...names.projects.map((p) => ({
      key: `project:${p.id}`,
      kind: 'project' as const,
      title: p.title,
      connections: reaching('projectIds', p.id),
    })),
    {
      key: 'nowhere',
      kind: 'nowhere',
      title: CONNECTION_SCOPE_COPY.nowhere,
      connections: scoped
        .filter(({ scope }) => scope && namedTitles(scope, names).length === 0)
        .map(({ connection }) => connection),
    },
  ]
  return sections.filter((section) => section.connections.length > 0)
}

/** A Used by to edit, from a connection's scope. Pure. */
export function usedByDraftOf(scope: ProviderConnectionScope | undefined): UsedByDraft {
  return {
    everywhere: scope === undefined,
    groupIds: [...(scope?.groupIds ?? [])],
    projectIds: [...(scope?.projectIds ?? [])],
  }
}

/** The scope a Used by stores: `null` for everywhere, else the lists that hold ids. Pure. */
export function usedByScopeOf(draft: UsedByDraft): ConnectionScopeChange {
  if (draft.everywhere) return null
  return {
    ...(draft.groupIds.length > 0 ? { groupIds: [...draft.groupIds] } : {}),
    ...(draft.projectIds.length > 0 ? { projectIds: [...draft.projectIds] } : {}),
  }
}

/** A Used by with one group or project in or out; choosing one leaves everywhere. Pure. */
export function toggleUsedBy(
  draft: UsedByDraft,
  kind: UsedByOption['kind'],
  id: string,
): UsedByDraft {
  const key = kind === 'group' ? 'groupIds' : 'projectIds'
  const ids = draft.everywhere ? [] : draft[key]
  const next = ids.includes(id) ? ids.filter((other) => other !== id) : [...ids, id]
  return {
    everywhere: false,
    groupIds: draft.everywhere ? [] : draft.groupIds,
    projectIds: draft.everywhere ? [] : draft.projectIds,
    [key]: next,
  }
}

/** A Used by with Everywhere on or off; the ids chosen stay for when it is off. Pure. */
export function usedByEverywhere(draft: UsedByDraft, on: boolean): UsedByDraft {
  return { ...draft, everywhere: on }
}

/** What the Used by being edited means, in a line. Pure. */
export function usedByHint(draft: UsedByDraft): string {
  if (draft.everywhere) return CONNECTION_SCOPE_COPY.everywhereHint
  return connectionScopeKind(usedByScopeOf(draft) ?? undefined) === 'nowhere'
    ? CONNECTION_SCOPE_COPY.nowhereHint
    : CONNECTION_SCOPE_COPY.chooseHint
}

function sameIds(a: readonly string[] | undefined, b: readonly string[] | undefined): boolean {
  const left = new Set(a ?? [])
  const right = new Set(b ?? [])
  return left.size === right.size && [...left].every((id) => right.has(id))
}

/** Whether saving the draft would store something other than `scope`. Pure. */
export function usedByChanged(
  scope: ProviderConnectionScope | undefined,
  draft: UsedByDraft,
): boolean {
  const next = usedByScopeOf(draft)
  if (next === null || scope === undefined) return (next === null) !== (scope === undefined)
  return !sameIds(scope.groupIds, next.groupIds) || !sameIds(scope.projectIds, next.projectIds)
}

/** Every group, then every project, the editor offers, each marked when chosen. Pure. */
export function usedByOptions(draft: UsedByDraft, names: ConnectionScopeNames): UsedByOption[] {
  const on = (ids: string[], id: string) => !draft.everywhere && ids.includes(id)
  return [
    ...names.groups.map((g) => ({
      kind: 'group' as const,
      id: g.id,
      label: g.title,
      on: on(draft.groupIds, g.id),
    })),
    ...names.projects.map((p) => ({
      kind: 'project' as const,
      id: p.id,
      label: p.title,
      on: on(draft.projectIds, p.id),
    })),
  ]
}

/** The scope a connection added from a group's or project's settings starts with. Pure. */
export function scopeForUsedIn(usedIn: ConnectionUsedIn): ProviderConnectionScope {
  return 'groupId' in usedIn ? { groupIds: [usedIn.groupId] } : { projectIds: [usedIn.projectId] }
}

/** The list with one connection's scope changed; `null` takes it off. The same list when the id is not held. Pure. */
export function withConnectionScope<C extends ConnectionWithScope>(
  connections: C[],
  id: string,
  change: ConnectionScopeChange,
): C[] {
  if (!connections.some((c) => c.id === id)) return connections
  return connections.map((c) => {
    if (c.id !== id) return c
    const { scope: _previous, ...rest } = c
    return (change === null ? rest : { ...rest, scope: change }) as C
  })
}

/** The group's or project's title, or its id once gone. Pure. */
export function connectionUsedInTitle(
  usedIn: ConnectionUsedIn,
  names: ConnectionScopeNames,
): string {
  if ('groupId' in usedIn) {
    return names.groups.find((g) => g.id === usedIn.groupId)?.title || usedIn.groupId
  }
  return names.projects.find((p) => p.id === usedIn.projectId)?.title || usedIn.projectId
}

/** Why a group or project may not use a connection, as the backend refuses it; `undefined` when it may. Pure. */
export function connectionNotUsedHere(
  connection: ConnectionWithScope & { name: string },
  usedIn: ConnectionUsedIn,
  names: ConnectionScopeNames,
): string | undefined {
  if (connectionsUsableIn([connection], usedIn, names).length > 0) return undefined
  return providerConnectionScopeRefusal(connection, connectionUsedInTitle(usedIn, names))
}

/** Sign-in actions that start a new connection under `scope`; a reconnect keeps its own. Pure. */
export function withSignInScope(
  oauth: ProviderOAuthActions,
  scope: ProviderConnectionScope | undefined,
): ProviderOAuthActions {
  if (!scope) return oauth
  return {
    ...oauth,
    start: (provider, body) => oauth.start(provider, body.connectionId ? body : { ...body, scope }),
  }
}
