import { beforeEach, describe, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({
  readProjectStories: vi.fn(),
  startStoryFromGroupStory: vi.fn(),
  addGroupRunLeg: vi.fn(),
}))
vi.mock('../api/groupRunAddLegApi', () => api)

import { GROUP_RUN_ADD_LEG_FROM_GROUP_STORY } from '../utils/groupRunAddLegConstants'
import { GroupRunAddLegStore } from './groupRunAddLegStore'

const TARGET = { groupId: 'factory', groupStoryId: 'gs1', members: ['be', 'web'] }

const deferred = <T>() => {
  let resolve!: (value: T) => void
  let reject!: (err: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

const refused = (status: number, error: string) => ({
  isAxiosError: true,
  response: { status, data: { error } },
})

const picked = async (storyId: string, projectId = 'docs') => {
  const s = new GroupRunAddLegStore('gr1')
  s.open()
  await s.pickProject(projectId)
  s.pickStory(storyId)
  return s
}

beforeEach(() => {
  for (const fn of Object.values(api)) fn.mockReset()
  api.readProjectStories.mockResolvedValue([{ id: 'a', title: 'A', features: [] }])
  api.addGroupRunLeg.mockResolvedValue({ id: 'gr1' })
})

describe('GroupRunAddLegStore', () => {
  it('opens on nothing picked, and closes keeping nothing', () => {
    const s = new GroupRunAddLegStore('gr1')
    s.open()
    expect(s.getState()).toMatchObject({ open: true, draft: {} })
    s.pickAfter('s-be')
    s.close()
    expect(s.getState()).toMatchObject({ open: false, draft: {} })
  })

  it('reads a project’s stories once, and a new project clears the story but keeps what it starts after', async () => {
    const s = new GroupRunAddLegStore('gr1')
    s.open()
    s.pickAfter('s-be')
    await s.pickProject('docs')
    s.pickStory('a')
    await s.pickProject('web')
    await s.pickProject('docs')
    expect(api.readProjectStories).toHaveBeenCalledTimes(2)
    expect(s.getState().draft).toEqual({ projectId: 'docs', after: 's-be' })
    expect(s.getState().stories.docs).toEqual([{ id: 'a', title: 'A', features: [] }])
  })

  it('says why a project’s stories could not be read, and reads them again when picked again', async () => {
    api.readProjectStories.mockRejectedValueOnce(refused(500, 'Down.'))
    const s = new GroupRunAddLegStore('gr1')
    await s.pickProject('docs')
    expect(s.getState().storiesErrors.docs).toBe('Down.')
    await s.pickProject('docs')
    expect(s.getState().storiesErrors).toEqual({})
    expect(s.getState().stories.docs).toBeDefined()
  })

  it('closes at once and says it is adding, then adds the leg on the story picked', async () => {
    const s = await picked('a')
    s.pickAfter('s-be')
    const adding = deferred<unknown>()
    api.addGroupRunLeg.mockReturnValueOnce(adding.promise)
    const done = s.confirm(TARGET)
    expect(s.getState()).toMatchObject({ open: false, adding: 'docs' })
    adding.resolve({ id: 'gr1' })
    expect(await done).toBe(true)
    expect(api.addGroupRunLeg).toHaveBeenCalledWith('gr1', {
      projectId: 'docs',
      storyId: 'a',
      dependsOn: ['s-be'],
      joinGroup: true,
    })
    expect(s.getState()).toMatchObject({ open: false, draft: {} })
    expect(s.getState().adding).toBeUndefined()
  })

  it('starts a story from the group story first, and adds the leg on it', async () => {
    api.startStoryFromGroupStory.mockResolvedValue({ id: 'new', title: 'Messaging', features: [] })
    const s = await picked(GROUP_RUN_ADD_LEG_FROM_GROUP_STORY, 'be')
    expect(await s.confirm(TARGET)).toBe(true)
    expect(api.startStoryFromGroupStory).toHaveBeenCalledWith('be', 'factory', 'gs1')
    expect(api.addGroupRunLeg).toHaveBeenCalledWith('gr1', {
      projectId: 'be',
      storyId: 'new',
      dependsOn: [],
      joinGroup: false,
    })
  })

  it('opens again with why and what was picked when refused, on the story it already started', async () => {
    api.startStoryFromGroupStory.mockResolvedValue({ id: 'new', title: 'Messaging', features: [] })
    api.addGroupRunLeg.mockRejectedValueOnce(refused(400, 'It is being completed.'))
    const s = await picked(GROUP_RUN_ADD_LEG_FROM_GROUP_STORY)
    expect(await s.confirm(TARGET)).toBe(false)
    expect(s.getState()).toMatchObject({
      open: true,
      error: 'It is being completed.',
      draft: { projectId: 'docs', storyId: 'new' },
    })
    expect(s.getState().adding).toBeUndefined()
    expect(s.getState().stories.docs?.map((story) => story.id)).toEqual(['a', 'new'])
    await s.confirm(TARGET)
    expect(api.startStoryFromGroupStory).toHaveBeenCalledTimes(1)
    expect(s.getState().error).toBeUndefined()
  })

  it('opens again with why when the story could not be started', async () => {
    api.startStoryFromGroupStory.mockRejectedValueOnce(refused(400, 'No group story.'))
    const s = await picked(GROUP_RUN_ADD_LEG_FROM_GROUP_STORY)
    expect(await s.confirm(TARGET)).toBe(false)
    expect(s.getState()).toMatchObject({ open: true, error: 'No group story.' })
    expect(api.addGroupRunLeg).not.toHaveBeenCalled()
  })

  it('sends nothing without a repo and a story, a group story to start from, or while one is being added', async () => {
    const none = new GroupRunAddLegStore('gr1')
    expect(await none.confirm(TARGET)).toBe(false)
    const fromNothing = await picked(GROUP_RUN_ADD_LEG_FROM_GROUP_STORY)
    expect(await fromNothing.confirm({ ...TARGET, groupStoryId: undefined })).toBe(false)
    const s = await picked('a')
    const adding = deferred<unknown>()
    api.addGroupRunLeg.mockReturnValueOnce(adding.promise)
    const first = s.confirm(TARGET)
    expect(await s.confirm(TARGET)).toBe(false)
    adding.resolve({})
    await first
    expect(api.addGroupRunLeg).toHaveBeenCalledTimes(1)
    expect(api.startStoryFromGroupStory).not.toHaveBeenCalled()
  })
})
