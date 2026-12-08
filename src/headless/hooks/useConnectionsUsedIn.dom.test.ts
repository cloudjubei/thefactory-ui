import { cleanup, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  connections: [] as unknown[],
  groups: [] as unknown[] | undefined,
  projects: [] as unknown[] | undefined,
}))

vi.mock('../contexts/ProviderConnectionsContext', () => ({
  useProviderConnections: () => ({ connections: mocks.connections }),
}))
vi.mock('../contexts/ProjectsGroupsContext', () => ({
  useOptionalProjectsGroups: () => (mocks.groups ? { groups: mocks.groups } : null),
}))
vi.mock('../contexts/ProjectsContext', () => ({
  useProjectsOptional: () => (mocks.projects ? { projects: mocks.projects } : null),
}))

import { useConnectionScopeNames, useConnectionsUsedIn } from './useConnectionsUsedIn'

const EVERYWHERE = { id: 'jira', name: 'Acme Jira', provider: 'jira' }
const AZURE = {
  id: 'azure',
  name: 'Cotterly boards',
  provider: 'azure-devops',
  scope: { groupIds: ['cotterly'] },
}
const ORB = { id: 'orb', name: 'ORB Jira', provider: 'jira', scope: { groupIds: ['orb'] } }

function hold() {
  mocks.connections = [EVERYWHERE, AZURE, ORB]
  mocks.groups = [
    { id: 'orb', title: 'ORB', type: 'MAIN' },
    { id: 'cotterly', title: '', type: 'MAIN' },
  ]
  mocks.projects = [
    {
      id: 'android',
      title: 'Android',
      overrides: { title: 'Cotterly Android' },
      mainGroupId: 'cotterly',
    },
    { id: 'bare' },
  ]
}

afterEach(cleanup)

describe('useConnectionScopeNames', () => {
  it('names groups and projects as shown, falling back to their ids', () => {
    hold()
    const { result } = renderHook(() => useConnectionScopeNames())
    expect(result.current).toEqual({
      groups: [
        { id: 'orb', title: 'ORB', type: 'MAIN' },
        { id: 'cotterly', title: 'cotterly', type: 'MAIN' },
      ],
      projects: [
        { id: 'android', title: 'Cotterly Android', mainGroupId: 'cotterly' },
        { id: 'bare', title: 'bare', mainGroupId: null },
      ],
    })
  })

  it('is empty outside the projects and groups providers', () => {
    hold()
    mocks.groups = undefined
    mocks.projects = undefined
    const { result } = renderHook(() => useConnectionScopeNames())
    expect(result.current).toEqual({ groups: [], projects: [] })
  })
})

describe('useConnectionsUsedIn', () => {
  it('lists every connection where nothing is named', () => {
    hold()
    const { result } = renderHook(() => useConnectionsUsedIn(undefined))
    expect(result.current.connections.map((c) => c.id)).toEqual(['jira', 'azure', 'orb'])
    expect(result.current.title).toBe('')
    expect(result.current.notUsedHere(ORB as never)).toBeUndefined()
  })

  it('lists a group only the connections it may use', () => {
    hold()
    const { result } = renderHook(() => useConnectionsUsedIn({ groupId: 'cotterly' }))
    expect(result.current.connections.map((c) => c.id)).toEqual(['jira', 'azure'])
    expect(result.current.all).toHaveLength(3)
  })

  it('gives a project its MAIN group’s connections and says why the rest are refused', () => {
    hold()
    const { result } = renderHook(() => useConnectionsUsedIn({ projectId: 'android' }))
    expect(result.current.connections.map((c) => c.id)).toEqual(['jira', 'azure'])
    expect(result.current.title).toBe('Cotterly Android')
    expect(result.current.notUsedHere(ORB as never)).toBe(
      "'ORB Jira' isn't used by Cotterly Android; change its Used by in Settings → Connections",
    )
  })

  it('keeps the same list while nothing changes', () => {
    hold()
    const { result, rerender } = renderHook(() => useConnectionsUsedIn({ groupId: 'orb' }))
    const first = result.current.connections
    rerender()
    expect(result.current.connections).toBe(first)
  })
})
