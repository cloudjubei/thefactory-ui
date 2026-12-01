import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

const state = vi.hoisted(() => ({
  active: undefined as string | undefined,
  set: vi.fn(),
}))
vi.mock('../contexts/ProjectsContext', () => ({
  useProjects: () => ({
    projects: [{ id: 'web' }, { id: 'api' }],
    activeProjectId: state.active,
    setActiveProjectId: state.set,
  }),
}))
import { useMemberProject } from './useMemberProject'

afterEach(() => {
  cleanup()
  state.set.mockReset()
  state.active = undefined
})

describe('useMemberProject', () => {
  it('makes the member the active project, and is ready once it is', async () => {
    state.active = 'web'
    const { result, rerender } = renderHook(() => useMemberProject('api'))
    expect(result.current).toBe(false)
    await act(async () => {})
    expect(state.set).toHaveBeenCalledWith('api')
    state.active = 'api'
    rerender()
    expect(result.current).toBe(true)
  })

  it('leaves the active project alone when the member already is it', async () => {
    state.active = 'web'
    const { result } = renderHook(() => useMemberProject('web'))
    await act(async () => {})
    expect(result.current).toBe(true)
    expect(state.set).not.toHaveBeenCalled()
  })

  it('never opens a project it does not know, or none', async () => {
    const unknown = renderHook(() => useMemberProject('gone'))
    const none = renderHook(() => useMemberProject(undefined))
    await act(async () => {})
    expect(unknown.result.current).toBe(false)
    expect(none.result.current).toBe(false)
    expect(state.set).not.toHaveBeenCalled()
  })
})
