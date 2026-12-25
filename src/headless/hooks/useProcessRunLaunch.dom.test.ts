import { renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { useProcessRunLaunch } from './useProcessRunLaunch'

const harness = vi.hoisted(() => ({ projects: [] as unknown[], groups: [] as unknown[] }))

vi.mock('../api', () => ({
  extractErrorMessage: String,
  previewProcessRun: vi.fn(),
  startProcessRun: vi.fn(),
  useAuth: () => ({ token: undefined }),
}))
vi.mock('../contexts/ProjectsContext', () => ({
  useProjects: () => ({ allProjects: harness.projects }),
}))
vi.mock('../contexts/ProjectsGroupsContext', () => ({
  useOptionalProjectsGroups: () => ({ groups: harness.groups }),
}))
vi.mock('./useProcesses', () => ({ useProcesses: () => ({ definitions: [] }) }))

const TWO_PARTS = {
  entry: 'web',
  parts: [
    { role: 'backend', project: 'api', serve: ['serve'] },
    { role: 'web', project: 'site', serve: ['serve'] },
  ],
}

function askedRefs(metadata: Record<string, unknown>) {
  harness.projects = [{ id: 'p1', mainGroupId: 'g1', metadata }]
  harness.groups = [{ id: 'g1', serveStack: TWO_PARTS }]
  const { result } = renderHook(() =>
    useProcessRunLaunch({
      key: 'k',
      scope: { kind: 'project', projectId: 'p1' },
      processId: undefined,
    }),
  )
  return result.current.repos.repos.map((repo) => repo.label)
}

describe('useProcessRunLaunch', () => {
  it('asks an App project for one ref, its App’s, whatever its main group serves', () => {
    expect(askedRefs({ hasApp: true, appDir: 'app' })).toEqual(['Ref'])
  })

  it('asks a project served by its main group for a ref per part', () => {
    expect(askedRefs({})).toEqual(['Backend ref', 'Web ref'])
  })
})
