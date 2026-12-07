import { beforeEach, describe, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({
  readGroupSignOffDemo: vi.fn(),
  buildGroupSignOffDemo: vi.fn(),
  rebuildGroupSignOffDemo: vi.fn(),
  stopGroupSignOffDemo: vi.fn(),
  deleteGroupSignOffDemo: vi.fn(),
}))
vi.mock('../api/groupSignOffDemoApi', () => api)

import { GROUP_SIGN_OFF_DEMO_TEXT } from '../utils/groupSignOffDemoConstants'
import { GroupSignOffDemoStore } from './groupSignOffDemoStore'

const repos = [
  { legId: 'be', name: 'compass-be' },
  { legId: 'web', name: 'compass-web-user' },
]

const DEMO = {
  groupRunId: 'g1',
  branch: 'demo/t-seed',
  note: 'Seed',
  by: 'person' as const,
  startedAt: 1,
  state: 'ready' as const,
  legs: [
    { legId: 'be', projectId: 'p-be', status: 'ready' as const },
    { legId: 'web', projectId: 'p-web', status: 'stale' as const },
  ],
}

const make = () => {
  const store = new GroupSignOffDemoStore(
    'g1',
    () => 'web',
    () => 50,
  )
  store.setRepos(repos)
  return store
}

beforeEach(() => {
  vi.resetAllMocks()
})

describe('GroupSignOffDemoStore', () => {
  it('ticks every repo on a fresh ask, and keeps a written ask when the repos come again', () => {
    const store = make()
    expect(store.getState().draft).toEqual({ note: '', legIds: ['be', 'web'] })
    store.setNote('Seed')
    store.toggleRepo('be')
    store.setRepos(repos)
    expect(store.getState().draft).toEqual({ note: 'Seed', legIds: ['web'] })
    store.toggleRepo('be')
    expect(store.getState().draft.legIds).toEqual(['be', 'web'])
  })

  it('reads the demo, and says why it could not', async () => {
    const store = make()
    api.readGroupSignOffDemo.mockResolvedValueOnce({ canBuild: true })
    await store.refresh()
    expect(store.getState().data).toEqual({ canBuild: true })
    expect(api.readGroupSignOffDemo).toHaveBeenCalledWith('g1')
    api.readGroupSignOffDemo.mockRejectedValueOnce(new Error('down'))
    await store.refresh()
    expect(store.getState().error).toBe('down')
  })

  it('shows the demo building the moment it is asked for, then as the server answers', async () => {
    const store = make()
    store.setNote(' Seed ')
    let answer: (value: unknown) => void = () => {}
    api.buildGroupSignOffDemo.mockReturnValue(new Promise((resolve) => (answer = resolve)))
    const building = store.build()
    expect(store.getState()).toMatchObject({ acting: 'build', editing: false })
    expect(store.getState().data?.demo).toMatchObject({ state: 'building', startedAt: 50 })
    expect(await store.build()).toBe(false)
    answer({ demo: DEMO, canBuild: false })
    expect(await building).toBe(true)
    expect(store.getState()).toMatchObject({ acting: undefined, data: { demo: DEMO } })
    expect(api.buildGroupSignOffDemo).toHaveBeenCalledWith('g1', {
      note: 'Seed',
      legIds: ['be', 'web'],
      decidedVia: 'web',
    })
  })

  it('sends no ask without a note or a repo', async () => {
    const store = make()
    expect(await store.build()).toBe(false)
    store.setNote('x')
    store.toggleRepo('be')
    store.toggleRepo('web')
    expect(await store.build()).toBe(false)
    expect(api.buildGroupSignOffDemo).not.toHaveBeenCalled()
  })

  it('goes back to how it was, with why, when the server refuses', async () => {
    const store = make()
    api.readGroupSignOffDemo.mockResolvedValue({ demo: DEMO, canBuild: true })
    await store.refresh()
    store.startChange()
    expect(store.getState()).toMatchObject({
      editing: true,
      draft: { note: 'Seed', legIds: ['be', 'web'] },
    })
    api.buildGroupSignOffDemo.mockRejectedValue(new Error('Post the ticket update first.'))
    expect(await store.build()).toBe(false)
    expect(store.getState()).toMatchObject({
      editing: true,
      data: { demo: DEMO },
      error: 'Post the ticket update first.',
    })
    store.cancelChange()
    expect(store.getState().editing).toBe(false)
  })

  it('rebuilds, stops and deletes, each shown at once', async () => {
    const store = make()
    api.readGroupSignOffDemo.mockResolvedValue({ demo: DEMO, canBuild: true })
    await store.refresh()
    api.rebuildGroupSignOffDemo.mockReturnValue(new Promise(() => {}))
    void store.rebuild()
    expect(store.getState().data?.demo?.legs.map((l) => l.status)).toEqual(['ready', 'waiting'])

    const other = make()
    await other.refresh()
    api.stopGroupSignOffDemo.mockRejectedValue({})
    expect(await other.stop()).toBe(false)
    expect(other.getState().error).toBe(GROUP_SIGN_OFF_DEMO_TEXT.actFailed)

    const third = make()
    await third.refresh()
    api.deleteGroupSignOffDemo.mockReturnValueOnce(new Promise(() => {}))
    void third.remove()
    expect(third.getState().data).toEqual({ canBuild: true })
    const fourth = make()
    await fourth.refresh()
    api.deleteGroupSignOffDemo.mockResolvedValue({ canBuild: true })
    expect(await fourth.remove()).toBe(true)
    expect(fourth.getState()).toMatchObject({ data: { canBuild: true }, editing: false })
    expect(api.deleteGroupSignOffDemo).toHaveBeenCalledWith('g1')
  })

  it('does nothing without a demo, and a stale read never overwrites an action', async () => {
    const store = make()
    expect(await store.rebuild()).toBe(false)
    expect(await store.stop()).toBe(false)
    expect(await store.remove()).toBe(false)
    let read: (value: unknown) => void = () => {}
    api.readGroupSignOffDemo.mockReturnValue(new Promise((resolve) => (read = resolve)))
    const reading = store.refresh()
    store.setNote('Seed')
    api.buildGroupSignOffDemo.mockResolvedValue({ demo: DEMO, canBuild: false })
    await store.build()
    read({ canBuild: true })
    await reading
    expect(store.getState().data).toEqual({ demo: DEMO, canBuild: false })
    const listener = vi.fn()
    const off = store.subscribe(listener)
    store.setNote('x')
    off()
    store.setNote('y')
    expect(listener).toHaveBeenCalledTimes(1)
  })
})
