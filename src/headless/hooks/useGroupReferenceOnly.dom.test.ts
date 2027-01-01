import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

type Group = { id: string; projects: string[]; referenceOnlyProjects?: string[] }

const held = vi.hoisted(() => ({
  groups: [] as Group[],
  updateGroup: vi.fn(),
}))

vi.mock('../contexts/ProjectsGroupsContext', () => ({
  useProjectsGroups: () => ({ groups: held.groups, updateGroup: held.updateGroup }),
}))
vi.mock('../contexts/ProjectsContext', () => ({
  useProjects: () => ({
    projects: [
      { id: 'api', title: 'shop-api' },
      { id: 'ios', title: 'shop-ios' },
    ],
  }),
}))

import { useGroupReferenceOnly } from './useGroupReferenceOnly'

const deferred = () => {
  let resolve: (value: unknown) => void = () => undefined
  let reject: (reason: unknown) => void = () => undefined
  const promise = new Promise((yes, no) => {
    resolve = yes
    reject = no
  })
  return { promise, resolve, reject }
}

beforeEach(() => {
  held.groups = [{ id: 'shop', projects: ['api', 'ios'], referenceOnlyProjects: ['api'] }]
  held.updateGroup.mockReset()
})

const shown = (rows: { referenceOnly: boolean }[]) => rows.map((row) => row.referenceOnly)

describe('useGroupReferenceOnly', () => {
  it('lists the group’s projects with what the group holds', () => {
    const { result } = renderHook(() => useGroupReferenceOnly('shop'))
    expect(result.current.rows).toEqual([
      { projectId: 'api', title: 'shop-api', referenceOnly: true },
      { projectId: 'ios', title: 'shop-ios', referenceOnly: false },
    ])
    expect(result.current.error).toBeNull()
  })

  it('switches at once and saves the group’s whole list', async () => {
    const save = deferred()
    held.updateGroup.mockReturnValue(save.promise)
    const { result } = renderHook(() => useGroupReferenceOnly('shop'))
    act(() => result.current.toggle('ios', true))
    expect(shown(result.current.rows)).toEqual([true, true])
    expect(held.updateGroup).toHaveBeenCalledWith('shop', {
      referenceOnlyProjects: ['api', 'ios'],
    })
    await act(async () => save.resolve({}))
    expect(result.current.error).toBeNull()
  })

  it('keeps a save in flight when another switch is flipped before it ends', () => {
    held.updateGroup.mockReturnValue(new Promise(() => undefined))
    const { result } = renderHook(() => useGroupReferenceOnly('shop'))
    act(() => result.current.toggle('ios', true))
    act(() => result.current.toggle('api', false))
    expect(held.updateGroup).toHaveBeenLastCalledWith('shop', { referenceOnlyProjects: ['ios'] })
    expect(shown(result.current.rows)).toEqual([false, true])
  })

  it('goes back and names the project when the save fails, and tries the same change again', async () => {
    held.updateGroup.mockRejectedValueOnce(new Error('offline'))
    const { result } = renderHook(() => useGroupReferenceOnly('shop'))
    act(() => result.current.toggle('ios', true))
    await waitFor(() =>
      expect(result.current.error).toBe('Reference only was not saved for shop-ios.'),
    )
    expect(shown(result.current.rows)).toEqual([true, false])

    held.updateGroup.mockResolvedValueOnce({})
    act(() => result.current.retry())
    expect(result.current.error).toBeNull()
    expect(shown(result.current.rows)).toEqual([true, true])
    expect(held.updateGroup).toHaveBeenLastCalledWith('shop', {
      referenceOnlyProjects: ['api', 'ios'],
    })
  })

  it('says nothing of a failed save the person has since switched again', async () => {
    const first = deferred()
    held.updateGroup.mockReturnValueOnce(first.promise)
    held.updateGroup.mockReturnValueOnce(new Promise(() => undefined))
    const { result } = renderHook(() => useGroupReferenceOnly('shop'))
    act(() => result.current.toggle('ios', true))
    act(() => result.current.toggle('ios', false))
    await act(async () => first.reject(new Error('offline')))
    expect(result.current.error).toBeNull()
    expect(shown(result.current.rows)).toEqual([true, false])
  })

  it('keeps a later switch of the same value when an earlier save of it fails', async () => {
    const first = deferred()
    held.updateGroup.mockReturnValueOnce(first.promise)
    held.updateGroup.mockReturnValue(new Promise(() => undefined))
    const { result } = renderHook(() => useGroupReferenceOnly('shop'))
    act(() => result.current.toggle('ios', true))
    act(() => result.current.toggle('ios', false))
    act(() => result.current.toggle('ios', true))
    await act(async () => first.reject(new Error('offline')))
    expect(result.current.error).toBeNull()
    expect(shown(result.current.rows)).toEqual([true, true])
  })

  it('clears a switch the server took once the group holds it', async () => {
    held.updateGroup.mockResolvedValue({})
    const { result, rerender } = renderHook(() => useGroupReferenceOnly('shop'))
    await act(async () => result.current.toggle('api', false))
    held.groups = [{ id: 'shop', projects: ['api', 'ios'], referenceOnlyProjects: [] }]
    rerender()
    expect(shown(result.current.rows)).toEqual([false, false])
  })

  it('has no rows and saves nothing for a group it does not know', () => {
    const { result } = renderHook(() => useGroupReferenceOnly('nope'))
    expect(result.current.rows).toEqual([])
    act(() => result.current.toggle('api', true))
    expect(held.updateGroup).not.toHaveBeenCalled()
  })
})
