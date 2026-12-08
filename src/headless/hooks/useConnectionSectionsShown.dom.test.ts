import { cleanup, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  connections: [] as unknown[],
  isLoaded: true,
  groups: [
    { id: 'osc', title: 'OSC', type: 'MAIN' },
    { id: 'covision', title: 'Covision', type: 'MAIN' },
  ] as unknown[],
  projects: [{ id: 'app', title: 'App', mainGroupId: 'osc' }] as unknown[],
}))

vi.mock('../contexts/ProviderConnectionsContext', () => ({
  useProviderConnections: () => ({ connections: mocks.connections, isLoaded: mocks.isLoaded }),
}))
vi.mock('../contexts/ProjectsGroupsContext', () => ({
  useOptionalProjectsGroups: () => ({ groups: mocks.groups }),
}))
vi.mock('../contexts/ProjectsContext', () => ({
  useProjectsOptional: () => ({ projects: mocks.projects }),
}))

import { useConnectionSectionsShown } from './useConnectionSectionsShown'

const OSC_ONLY = { groupIds: ['osc'] }

function hold() {
  mocks.isLoaded = true
  mocks.connections = [
    { id: 'jira', name: 'Jira', provider: 'jira' },
    { id: 'slack', name: 'Slack', provider: 'slack', scope: OSC_ONLY },
    {
      id: 'zen',
      name: 'Zen',
      provider: 'mcp-server',
      baseUrl: 'https://zen.example.com/mcp',
      scope: OSC_ONLY,
    },
    {
      id: 'loom',
      name: 'Loom',
      provider: 'recording-site',
      config: { siteId: 'loom' },
      scope: OSC_ONLY,
    },
  ]
}

afterEach(cleanup)

describe('useConnectionSectionsShown', () => {
  it('shows every section in the group the connections are used by', () => {
    hold()
    const { result } = renderHook(() => useConnectionSectionsShown({ groupId: 'osc' }))
    expect(result.current).toEqual({
      isLoaded: true,
      slack: true,
      mcpServers: true,
      recordingSiteIds: ['loom'],
    })
  })

  it('shows none in a group they are not used by', () => {
    hold()
    const { result } = renderHook(() => useConnectionSectionsShown({ groupId: 'covision' }))
    expect(result.current).toEqual({
      isLoaded: true,
      slack: false,
      mcpServers: false,
      recordingSiteIds: [],
    })
  })

  it('gives a project its main group’s', () => {
    hold()
    const { result } = renderHook(() => useConnectionSectionsShown({ projectId: 'app' }))
    expect(result.current.mcpServers).toBe(true)
  })

  it('shows nothing until the connections are read', () => {
    hold()
    mocks.isLoaded = false
    const { result } = renderHook(() => useConnectionSectionsShown({ groupId: 'osc' }))
    expect(result.current).toEqual({
      isLoaded: false,
      slack: false,
      mcpServers: false,
      recordingSiteIds: [],
    })
  })
})
