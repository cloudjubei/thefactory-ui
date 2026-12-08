import { useCallback, useMemo } from 'react'
import type { GetProviderConnectionResponse } from '../api/generated'
import { useProviderConnections } from '../contexts/ProviderConnectionsContext'
import { useProjectsOptional } from '../contexts/ProjectsContext'
import { useOptionalProjectsGroups } from '../contexts/ProjectsGroupsContext'
import {
  connectionNotUsedHere,
  connectionsUsableIn,
  connectionUsedInTitle,
} from '../utils/providerConnectionScope'
import type { ConnectionScopeNames, ConnectionUsedIn } from '../utils/providerConnectionScopeTypes'

export type UseConnectionsUsedIn = {
  /** The connections the group or project may use; every one where neither is named. */
  connections: GetProviderConnectionResponse[]
  /** Every connection held. */
  all: GetProviderConnectionResponse[]
  names: ConnectionScopeNames
  /** The group's or project's title; empty where neither is named. */
  title: string
  /** Why the group or project may not use a connection; `undefined` when it may. */
  notUsedHere: (connection: GetProviderConnectionResponse) => string | undefined
}

/** The groups and projects a connection's Used by can name, as the app holds them. */
export function useConnectionScopeNames(): ConnectionScopeNames {
  const groups = useOptionalProjectsGroups()?.groups
  const projects = useProjectsOptional()?.projects
  return useMemo(
    () => ({
      groups: (groups ?? []).map((g) => ({ id: g.id, title: g.title || g.id, type: g.type })),
      projects: (projects ?? []).map((p) => ({
        id: p.id,
        title: p.overrides?.title ?? p.title ?? p.id,
        mainGroupId: p.mainGroupId ?? null,
      })),
    }),
    [groups, projects],
  )
}

/** The provider connections a group or project may use, kept live as connections and their Used by change. */
export function useConnectionsUsedIn(usedIn: ConnectionUsedIn | undefined): UseConnectionsUsedIn {
  const { connections: all } = useProviderConnections()
  const names = useConnectionScopeNames()
  const groupId = usedIn && 'groupId' in usedIn ? usedIn.groupId : undefined
  const projectId = usedIn && 'projectId' in usedIn ? usedIn.projectId : undefined
  const where = useMemo<ConnectionUsedIn | undefined>(
    () =>
      groupId !== undefined ? { groupId } : projectId !== undefined ? { projectId } : undefined,
    [groupId, projectId],
  )
  const connections = useMemo(() => connectionsUsableIn(all, where, names), [all, where, names])
  const notUsedHere = useCallback(
    (connection: GetProviderConnectionResponse) =>
      where ? connectionNotUsedHere(connection, where, names) : undefined,
    [where, names],
  )
  return {
    connections,
    all,
    names,
    title: where ? connectionUsedInTitle(where, names) : '',
    notUsedHere,
  }
}
