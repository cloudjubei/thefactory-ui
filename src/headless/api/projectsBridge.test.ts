import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('./generated', () => ({
  listProjects: vi.fn(),
  listProjectsGroups: vi.fn(),
}))

import { listProjects, listProjectsGroups } from './generated'
import { dispatchProjectsBridge } from './projectsBridge.js'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const asMock = (fn: unknown) => fn as any

beforeEach(() => {
  vi.resetAllMocks()
})

describe('dispatchProjectsBridge', () => {
  it('lists projects', async () => {
    asMock(listProjects).mockResolvedValue({
      data: [
        { id: 'p1', title: 'One' },
        { id: 'p2', title: 'Two' },
      ],
    })
    const res = await dispatchProjectsBridge({ type: 'overseer:projects.list' })
    expect(listProjects).toHaveBeenCalledWith({ throwOnError: true })
    expect(res).toEqual([
      { id: 'p1', title: 'One' },
      { id: 'p2', title: 'Two' },
    ])
  })

  it('lists the groups, each without the tools projects a person never sees', async () => {
    const backend = { id: 'g1', title: 'Backend', type: 'MAIN', projects: ['p1', 'p1-tools'] }
    const apps = { id: 'g2', title: 'Apps', type: 'SCOPE', projects: ['p1'] }
    asMock(listProjectsGroups).mockResolvedValue({ data: [backend, apps] })
    asMock(listProjects).mockResolvedValue({
      data: [{ id: 'p1' }, { id: 'p1-tools', toolsOf: { projectId: 'p1' } }],
    })
    await expect(dispatchProjectsBridge({ type: 'overseer:groups.list' })).resolves.toEqual([
      { ...backend, projects: ['p1'] },
      apps,
    ])
    expect(listProjectsGroups).toHaveBeenCalledWith({ throwOnError: true })
  })

  it('returns undefined for non-projects messages', async () => {
    expect(await dispatchProjectsBridge({ type: 'overseer:data.query' })).toBeUndefined()
    expect(listProjects).not.toHaveBeenCalled()
  })

  it('throws on an unknown projects op', async () => {
    await expect(dispatchProjectsBridge({ type: 'overseer:projects.nope' })).rejects.toThrow(
      /unknown/i,
    )
  })

  it('throws on an unknown groups op', async () => {
    await expect(dispatchProjectsBridge({ type: 'overseer:groups.nope' })).rejects.toThrow(
      'groups.nope',
    )
  })

  it('says why the groups could not be read', async () => {
    asMock(listProjects).mockResolvedValue({ data: [] })
    asMock(listProjectsGroups).mockRejectedValue({
      response: { data: { error: 'group store unavailable' } },
    })
    await expect(dispatchProjectsBridge({ type: 'overseer:groups.list' })).rejects.toThrow(
      'group store unavailable',
    )
  })

  it('surfaces the real backend error message from the axios response body', async () => {
    asMock(listProjects).mockRejectedValue({
      message: 'Request failed with status code 500',
      response: { data: { error: 'project store unavailable' } },
    })
    await expect(dispatchProjectsBridge({ type: 'overseer:projects.list' })).rejects.toThrow(
      'project store unavailable',
    )
  })
})
