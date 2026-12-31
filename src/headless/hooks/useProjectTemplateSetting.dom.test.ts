import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const host = vi.hoisted(() => ({
  updateProject: vi.fn(),
  refresh: vi.fn(async () => {}),
  projects: [] as { id: string; metadata: Record<string, unknown> }[],
  activeProjectId: 'recipes' as string | null,
}))
vi.mock('../api', () => ({ updateProject: host.updateProject }))
vi.mock('../contexts/ProjectsContext', () => ({ useProjects: () => host }))
vi.mock('../contexts/AppSettingsContext', () => ({ useOptionalAppSettings: () => null }))

import { useProjectTemplateSetting } from './useProjectTemplateSetting'
import { useTabNoticeShown } from './useTabNoticeShown'

const deferred = () => {
  let resolve!: () => void
  let reject!: (err: Error) => void
  const promise = new Promise<void>((ok, no) => {
    resolve = ok
    reject = no
  })
  return { promise, resolve, reject }
}

beforeEach(() => {
  vi.clearAllMocks()
  host.updateProject.mockResolvedValue({})
  host.projects = [
    { id: 'recipes', metadata: { isTemplate: true, hasApp: true } },
    { id: 'plain', metadata: {} },
    {
      id: 'made',
      metadata: {
        hasApp: true,
        templateTabs: ['app', 'files', 'settings'],
        templateProvenance: { templateId: 'recipes', commit: 'abc' },
      },
    },
  ]
})

describe('useProjectTemplateSetting', () => {
  it('is nothing for a project that is no template', () => {
    expect(renderHook(() => useProjectTemplateSetting('plain')).result.current.metadata).toBe(
      undefined,
    )
  })

  it('shows a pick at once, before it is saved', async () => {
    const save = deferred()
    host.updateProject.mockReturnValue(save.promise)
    const hook = renderHook(() => useProjectTemplateSetting('recipes'))
    const next = { ...host.projects[0]!.metadata, templateTabs: ['app', 'files', 'settings'] }
    act(() => hook.result.current.change(next))
    expect(hook.result.current.metadata).toEqual(next)
    await waitFor(() =>
      expect(host.updateProject).toHaveBeenCalledWith({
        path: { id: 'recipes' },
        body: { metadata: next },
        throwOnError: true,
      }),
    )
    await act(async () => save.resolve())
  })

  it('takes a refused pick back and says so', async () => {
    host.updateProject.mockRejectedValue(new Error('Not allowed'))
    const hook = renderHook(() => useProjectTemplateSetting('recipes'))
    act(() => hook.result.current.change({ isTemplate: true, templateTabs: ['app'] }))
    await waitFor(() => expect(hook.result.current.error).toBe('Not allowed'))
    expect(hook.result.current.metadata).toEqual(host.projects[0]!.metadata)
  })

  it('saves quick picks one after another, ending on the last', async () => {
    const first = deferred()
    host.updateProject.mockReturnValueOnce(first.promise)
    const hook = renderHook(() => useProjectTemplateSetting('recipes'))
    act(() => hook.result.current.change({ isTemplate: true, n: 1 }))
    await waitFor(() => expect(host.updateProject).toHaveBeenCalledTimes(1))
    act(() => hook.result.current.change({ isTemplate: true, n: 2 }))
    act(() => hook.result.current.change({ isTemplate: true, n: 3 }))
    expect(host.updateProject).toHaveBeenCalledTimes(1)
    await act(async () => first.resolve())
    await waitFor(() => expect(host.updateProject).toHaveBeenCalledTimes(2))
    expect(host.updateProject.mock.calls[1]![0].body.metadata.n).toBe(3)
  })
})

describe('useTabNoticeShown', () => {
  it('leaves out notices about tabs the view does not show', () => {
    const shown = renderHook(() => useTabNoticeShown()).result.current
    expect(shown('git', 'made')).toBe(false)
    expect(shown('files', 'made')).toBe(true)
    expect(shown('git')).toBe(true)
    expect(shown('git', 'unknown')).toBe(true)
  })
})
