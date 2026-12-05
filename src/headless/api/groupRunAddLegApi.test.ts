import { beforeEach, describe, expect, it, vi } from 'vitest'

const sdk = vi.hoisted(() => ({
  addProcessGroupLeg: vi.fn(),
  listStories: vi.fn(),
}))
vi.mock('./generated', () => sdk)

import { addGroupRunLeg, readProjectStories } from './groupRunAddLegApi'

beforeEach(() => {
  for (const fn of Object.values(sdk)) fn.mockReset()
})

describe('the add-a-repo calls', () => {
  it('read a project’s stories', async () => {
    sdk.listStories.mockResolvedValue({ data: [{ id: 's1' }] })
    expect(await readProjectStories('docs')).toEqual([{ id: 's1' }])
    expect(sdk.listStories).toHaveBeenCalledWith({
      path: { projectId: 'docs' },
      throwOnError: true,
    })
  })

  it('add the leg', async () => {
    sdk.addProcessGroupLeg.mockResolvedValue({ data: { id: 'gr1' } })
    const body = { projectId: 'docs', storyId: 's1', dependsOn: [], joinGroup: true }
    expect(await addGroupRunLeg('gr1', body)).toEqual({ id: 'gr1' })
    expect(sdk.addProcessGroupLeg).toHaveBeenCalledWith({
      path: { groupRunId: 'gr1' },
      body,
      throwOnError: true,
    })
  })

  it('add the leg on a story the backend starts from the group story, in the same call', async () => {
    sdk.addProcessGroupLeg.mockResolvedValue({ data: { id: 'gr1' } })
    const body = { projectId: 'docs', fromGroupStory: true, dependsOn: ['s-be'], joinGroup: false }
    await addGroupRunLeg('gr1', body)
    expect(sdk.addProcessGroupLeg).toHaveBeenCalledTimes(1)
    expect(sdk.addProcessGroupLeg).toHaveBeenCalledWith({
      path: { groupRunId: 'gr1' },
      body,
      throwOnError: true,
    })
  })
})
