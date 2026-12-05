import { beforeEach, describe, expect, it, vi } from 'vitest'

const sdk = vi.hoisted(() => ({
  addProcessGroupLeg: vi.fn(),
  createFeature: vi.fn(),
  createStory: vi.fn(),
  getGroupStory: vi.fn(),
  listStories: vi.fn(),
}))
vi.mock('./generated', () => sdk)

import { GROUP_RUN_ADD_LEG_TEXT } from '../utils/groupRunAddLegConstants'
import { addGroupRunLeg, readProjectStories, startStoryFromGroupStory } from './groupRunAddLegApi'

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

  it('start a story from the group story, with a line back to it and one feature to work', async () => {
    sdk.getGroupStory.mockResolvedValue({ data: { title: 'Messaging', description: 'Send them.' } })
    sdk.createStory.mockResolvedValue({ data: { id: 'new', features: [] } })
    sdk.createFeature.mockResolvedValue({ data: { id: 'new', features: [{ id: 'f1' }] } })

    expect(await startStoryFromGroupStory('docs', 'factory', 'gs1')).toEqual({
      id: 'new',
      features: [{ id: 'f1' }],
    })
    expect(sdk.getGroupStory).toHaveBeenCalledWith({
      path: { groupId: 'factory', groupStoryId: 'gs1' },
      throwOnError: true,
    })
    expect(sdk.createStory).toHaveBeenCalledWith({
      path: { projectId: 'docs' },
      body: {
        title: 'Messaging',
        description: `Send them.\n\n${GROUP_RUN_ADD_LEG_TEXT.partOf('Messaging')}`,
      },
      throwOnError: true,
    })
    expect(sdk.createFeature).toHaveBeenCalledWith({
      path: { projectId: 'docs', storyId: 'new' },
      body: { title: 'Messaging', description: 'Send them.', context: [] },
      throwOnError: true,
    })
  })

  it('give the feature the title to work from when the group story has no description', async () => {
    sdk.getGroupStory.mockResolvedValue({ data: { title: 'Messaging', description: '' } })
    sdk.createStory.mockResolvedValue({ data: { id: 'new', features: [] } })
    sdk.createFeature.mockResolvedValue({ data: { id: 'new', features: [{ id: 'f1' }] } })
    await startStoryFromGroupStory('docs', 'factory', 'gs1')
    expect(sdk.createFeature.mock.calls[0]![0].body.description).toBe('Messaging')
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
})
