import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { WorkScope } from 'thefactory-tools/types'

const mocks = vi.hoisted(() => ({ searchFiles: vi.fn(), searchGroupFiles: vi.fn() }))
vi.mock('../api/AuthContext', () => ({ useAuth: () => ({ token: 't' }) }))
vi.mock('../api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../api')>()),
  searchFiles: mocks.searchFiles,
  searchGroupFiles: mocks.searchGroupFiles,
}))
import { useProjectSearch } from './useProjectSearch'

const project: WorkScope = { kind: 'project', projectId: 'web' }
const group: WorkScope = { kind: 'group', groupId: 'shop' }

beforeEach(() => {
  vi.useFakeTimers()
  mocks.searchFiles.mockReset().mockResolvedValue({ data: [{ path: 'src/cart.ts' }] })
  mocks.searchGroupFiles.mockReset().mockResolvedValue({
    data: {
      members: [
        { projectId: 'web', result: [{ path: 'src/cart.ts' }] },
        { projectId: 'api', error: 'index busy' },
        { projectId: 'admin', result: [{ path: 'cart.md' }, { path: 'b.md' }] },
      ],
    },
  })
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

async function settle() {
  await act(() => vi.advanceTimersByTimeAsync(300))
  await act(async () => {})
}

describe('useProjectSearch', () => {
  it('searches a project, every result its own', async () => {
    const { result } = renderHook(() => useProjectSearch(project, 'cart'))
    await settle()
    expect(mocks.searchFiles).toHaveBeenCalledWith(
      expect.objectContaining({ path: { projectId: 'web' }, body: { query: 'cart' } }),
    )
    expect(result.current.status).toBe('done')
    expect(result.current.rows.map((r) => r.key)).toEqual(['file:web:src/cart.ts'])
    expect(result.current.members).toEqual([])
  })

  it('searches a group’s members at once, counting each and showing one member’s alone', async () => {
    const { result } = renderHook(() => useProjectSearch(group, 'cart'))
    await settle()
    expect(mocks.searchGroupFiles).toHaveBeenCalledWith(
      expect.objectContaining({ path: { groupId: 'shop' }, body: { query: 'cart' } }),
    )
    expect(result.current.status).toBe('done')
    expect(result.current.members).toEqual([
      { projectId: 'web', count: 1 },
      { projectId: 'api', count: 0, error: 'index busy' },
      { projectId: 'admin', count: 2 },
    ])
    expect(result.current.rows).toHaveLength(3)
    act(() => result.current.setMember('admin'))
    expect(result.current.rows.map((r) => r.projectId)).toEqual(['admin', 'admin'])
    act(() => result.current.setMember(undefined))
    expect(result.current.rows).toHaveLength(3)
  })

  it('fails a group search only when no member could be searched', async () => {
    mocks.searchGroupFiles.mockResolvedValueOnce({
      data: {
        members: [
          { projectId: 'web', error: 'gone' },
          { projectId: 'api', error: 'x' },
        ],
      },
    })
    const { result } = renderHook(() => useProjectSearch(group, 'cart'))
    await settle()
    expect(result.current.status).toBe('error')
    expect(result.current.error).toBe('gone')
  })

  it('answers a group with no members with nothing found', async () => {
    mocks.searchGroupFiles.mockResolvedValueOnce({ data: { members: [] } })
    const { result } = renderHook(() => useProjectSearch(group, 'cart'))
    await settle()
    expect(result.current.status).toBe('done')
    expect(result.current.rows).toEqual([])
  })

  it('shows the request’s failure, and searches again on retry', async () => {
    mocks.searchFiles.mockRejectedValueOnce(new Error('offline'))
    const { result } = renderHook(() => useProjectSearch(project, 'cart'))
    await settle()
    expect(result.current.status).toBe('error')
    expect(result.current.error).toBe('offline')
    act(() => result.current.retry())
    await settle()
    expect(result.current.status).toBe('done')
  })

  it('forgets the picked member and the last results when the scope changes', async () => {
    const { result, rerender } = renderHook(({ scope }) => useProjectSearch(scope, 'cart'), {
      initialProps: { scope: group as WorkScope },
    })
    await settle()
    act(() => result.current.setMember('admin'))
    rerender({ scope: project })
    expect(result.current.member).toBeUndefined()
    expect(result.current.status).toBe('searching')
    await settle()
    expect(result.current.rows.map((r) => r.key)).toEqual(['file:web:src/cart.ts'])
  })

  it('searches nothing without a scope or with too little typed', async () => {
    const { result } = renderHook(() => useProjectSearch(undefined, 'cart'))
    await settle()
    const short = renderHook(() => useProjectSearch(project, 'c'))
    await settle()
    expect(mocks.searchFiles).not.toHaveBeenCalled()
    expect(mocks.searchGroupFiles).not.toHaveBeenCalled()
    expect(short.result.current.status).toBe('short')
    expect(result.current.rows).toEqual([])
  })
})
