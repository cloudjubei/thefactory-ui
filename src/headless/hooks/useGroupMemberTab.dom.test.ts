import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  listGroupFiles: vi.fn(),
  getGroupGitStatus: vi.fn(),
  getGroupKnowledgeOverview: vi.fn(),
  token: 't' as string | undefined,
}))
vi.mock('../api/AuthContext', () => ({ useAuth: () => ({ token: mocks.token }) }))
vi.mock('../contexts/ProjectsContext', () => ({
  useProjectsOptional: () => ({ projects: [{ id: 'web', title: 'Web' }] }),
}))
vi.mock('../api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../api')>()),
  listGroupFiles: mocks.listGroupFiles,
  getGroupGitStatus: mocks.getGroupGitStatus,
  getGroupKnowledgeOverview: mocks.getGroupKnowledgeOverview,
}))
import { useGroupMemberTab } from './useGroupMemberTab'

const ok = { ok: true as const, result: { code: 0, stdout: '', stderr: '' } }

beforeEach(() => {
  mocks.token = 't'
  mocks.listGroupFiles.mockReset().mockResolvedValue({
    data: {
      members: [
        { projectId: 'web', result: ['src'] },
        { projectId: 'api', result: [] },
      ],
    },
  })
  mocks.getGroupGitStatus.mockReset().mockResolvedValue({
    data: {
      members: [
        {
          projectId: 'web',
          result: { ...ok, branch: 'main', status: { staged: ['a'], unstaged: [], untracked: [] } },
        },
      ],
    },
  })
  mocks.getGroupKnowledgeOverview.mockReset().mockResolvedValue({
    data: { members: [{ projectId: 'web', result: { hasCheckout: false } }] },
  })
})
afterEach(() => cleanup())

describe('useGroupMemberTab', () => {
  it('lists each member of the Files tab, titled from the projects', async () => {
    const { result } = renderHook(() => useGroupMemberTab('shop-files', 'files'))
    await act(async () => {})
    expect(mocks.listGroupFiles).toHaveBeenCalledWith(
      expect.objectContaining({ path: { groupId: 'shop-files' } }),
    )
    expect(result.current.loaded).toBe(true)
    expect(result.current.rows.map((r) => [r.title, r.detail])).toEqual([
      ['Web', 'src'],
      ['api', 'Empty'],
    ])
  })

  it('reads the Git and Knowledge tabs from their own routes', async () => {
    const git = renderHook(() => useGroupMemberTab('shop-git', 'git'))
    const knowledge = renderHook(() => useGroupMemberTab('shop-git', 'knowledge'))
    await act(async () => {})
    expect(git.result.current.rows).toEqual([
      { projectId: 'web', title: 'Web', branch: 'main', detail: '1 change', tone: 'attention' },
    ])
    expect(knowledge.result.current.rows[0]?.detail).toBe('No checkout here')
  })

  it('says why the members could not be read, and reads again on refresh', async () => {
    mocks.listGroupFiles.mockRejectedValueOnce(new Error('offline'))
    const { result } = renderHook(() => useGroupMemberTab('shop-fail', 'files'))
    await act(async () => {})
    expect(result.current.error).toBe('offline')
    await act(() => result.current.refresh())
    expect(result.current.error).toBeUndefined()
    expect(result.current.rows).toHaveLength(2)
  })

  it('idles without a group or a sign-in', async () => {
    const { result } = renderHook(() => useGroupMemberTab(undefined, 'files'))
    mocks.token = undefined
    renderHook(() => useGroupMemberTab('shop-signed-out', 'files'))
    await act(async () => {})
    await act(() => result.current.refresh())
    expect(mocks.listGroupFiles).not.toHaveBeenCalled()
    expect(result.current.rows).toEqual([])
  })
})
