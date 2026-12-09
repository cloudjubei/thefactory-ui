import type { ReactNode } from 'react'
import { act, cleanup, renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({
  listStories: vi.fn(),
  getStoriesOrder: vi.fn(),
  listeners: new Map<string, Set<(data: unknown) => void>>(),
  projectId: 'p0',
}))

vi.mock('../api/generated', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../api/generated')>()),
  listStories: api.listStories,
  getStoriesOrder: api.getStoriesOrder,
}))

vi.mock('../utils/swrFetch', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../utils/swrFetch')>()),
  REVALIDATE_TIMEOUT_MS: 30,
}))

vi.mock('../utils/storiesLoadConstants', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../utils/storiesLoadConstants')>()),
  STORIES_FIRST_READ_TIMEOUT_MS: 150,
}))

vi.mock('../api/ApiContext', () => ({
  useApi: () => ({
    ws: {
      on: (topic: string, listener: (data: unknown) => void) => {
        const set = api.listeners.get(topic) ?? new Set()
        set.add(listener)
        api.listeners.set(topic, set)
        return () => set.delete(listener)
      },
    },
  }),
}))

vi.mock('./ProjectsContext', () => ({
  useProjects: () => ({ activeProjectId: api.projectId, allProjects: [] }),
}))

import { StoriesProvider, useStories } from './StoriesContext'
import { STORIES_FIRST_READ_TIMEOUT_MESSAGE } from '../utils/storiesLoadConstants'

type Answer = { status: number; data: unknown; headers: Record<string, string> }

function pendingRead() {
  let resolve!: (value: Answer) => void
  let signal: AbortSignal | undefined
  const fn = (options: { signal?: AbortSignal }) => {
    signal = options.signal
    return new Promise<Answer>((done, fail) => {
      resolve = done
      options.signal?.addEventListener('abort', () => fail(new Error('aborted')))
    })
  }
  return {
    fn,
    resolve: (value: Answer) => resolve(value),
    aborted: () => signal?.aborted ?? false,
  }
}

const ok = (data: unknown): Answer => ({ status: 200, data, headers: {} })
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms))

function wrapper({ children }: { children: ReactNode }) {
  return <StoriesProvider>{children}</StoriesProvider>
}

function emit(topic: string, data: unknown) {
  api.listeners.get(topic)?.forEach((listener) => listener(data))
}

let next = 0

beforeEach(() => {
  api.projectId = `project-${++next}`
  api.listeners.clear()
  api.getStoriesOrder.mockResolvedValue(ok([]))
})

afterEach(() => {
  cleanup()
  vi.resetAllMocks()
})

describe('StoriesProvider — a slow first read', () => {
  it('keeps loading a project it holds nothing for past the revalidate limit, never an empty list', async () => {
    const read = pendingRead()
    api.listStories.mockImplementationOnce(read.fn)
    const { result } = renderHook(useStories, { wrapper })
    await act(() => wait(80))
    expect(read.aborted()).toBe(false)
    expect(result.current.isLoaded).toBe(false)
    await act(async () => read.resolve(ok([{ id: 's1', title: 'One', features: [] }])))
    await waitFor(() => expect(result.current.isLoaded).toBe(true))
    expect(result.current.stories.map((s) => s.id)).toEqual(['s1'])
  })

  it('lets a story event wait for the read on its way and reads once more after it', async () => {
    const first = pendingRead()
    api.listStories.mockImplementationOnce(first.fn)
    const { result } = renderHook(useStories, { wrapper })
    await waitFor(() => expect(api.listStories).toHaveBeenCalledTimes(1))
    act(() => emit('stories:updated', { projectId: api.projectId }))
    act(() => emit('stories:updated', { projectId: api.projectId }))
    expect(first.aborted()).toBe(false)
    expect(api.listStories).toHaveBeenCalledTimes(1)
    api.listStories.mockResolvedValue(ok([{ id: 's2', title: 'Two', features: [] }]))
    await act(async () => first.resolve(ok([{ id: 's1', title: 'One', features: [] }])))
    await waitFor(() => expect(result.current.stories.map((s) => s.id)).toEqual(['s2']))
    expect(api.listStories).toHaveBeenCalledTimes(2)
  })

  it('cuts off a first read that never answers at its own longer limit, with an error, never an empty list', async () => {
    const read = pendingRead()
    api.listStories.mockImplementationOnce(read.fn)
    const { result } = renderHook(useStories, { wrapper })
    await act(() => wait(200))
    expect(read.aborted()).toBe(true)
    expect(result.current.isLoaded).toBe(true)
    expect(result.current.loadError?.message).toBe(STORIES_FIRST_READ_TIMEOUT_MESSAGE)
    expect(result.current.stories).toEqual([])
  })

  it('reads afresh after a stalled first read is cut off when a story event came during it', async () => {
    const stalled = pendingRead()
    api.listStories.mockImplementationOnce(stalled.fn)
    const { result } = renderHook(useStories, { wrapper })
    await waitFor(() => expect(api.listStories).toHaveBeenCalledTimes(1))
    act(() => emit('stories:updated', { projectId: api.projectId }))
    api.listStories.mockResolvedValue(ok([{ id: 's2', title: 'Two', features: [] }]))
    await waitFor(() => expect(result.current.stories.map((s) => s.id)).toEqual(['s2']), {
      timeout: 1000,
    })
    expect(stalled.aborted()).toBe(true)
    expect(result.current.loadError).toBeNull()
    expect(api.listStories).toHaveBeenCalledTimes(2)
  })

  it('shows loading again while a failed first read is retried', async () => {
    api.listStories.mockRejectedValueOnce(new Error('backend down'))
    const { result } = renderHook(useStories, { wrapper })
    await waitFor(() => expect(result.current.loadError?.message).toBe('backend down'))
    expect(result.current.isLoaded).toBe(true)
    const retry = pendingRead()
    api.listStories.mockImplementationOnce(retry.fn)
    act(() => void result.current.refresh())
    expect(result.current.isLoaded).toBe(false)
    await act(async () => retry.resolve(ok([{ id: 's1', title: 'One', features: [] }])))
    await waitFor(() => expect(result.current.isLoaded).toBe(true))
    expect(result.current.loadError).toBeNull()
    expect(result.current.stories.map((s) => s.id)).toEqual(['s1'])
  })

  it('lets a late re-read of the project left behind leave the newly opened project loading to its end', async () => {
    api.listStories.mockResolvedValueOnce(ok([{ id: 'a1', title: 'A', features: [] }]))
    const { result, rerender } = renderHook(useStories, { wrapper })
    await waitFor(() => expect(result.current.stories.map((s) => s.id)).toEqual(['a1']))
    const leftBehindRefresh = result.current.refresh
    const opened = pendingRead()
    api.listStories.mockImplementationOnce(opened.fn)
    api.projectId = `project-${++next}`
    rerender()
    await waitFor(() => expect(api.listStories).toHaveBeenCalledTimes(2))
    api.listStories.mockResolvedValue(ok([{ id: 'a2', title: 'A again', features: [] }]))
    await act(() => leftBehindRefresh())
    expect(opened.aborted()).toBe(false)
    expect(api.listStories).toHaveBeenCalledTimes(2)
    await act(async () => opened.resolve(ok([{ id: 'b1', title: 'B', features: [] }])))
    await waitFor(() => expect(result.current.isLoaded).toBe(true))
    expect(result.current.stories.map((s) => s.id)).toEqual(['b1'])
  })

  it('still cuts off a re-read of a project it holds, keeping what it shows', async () => {
    api.listStories.mockResolvedValueOnce(ok([{ id: 's1', title: 'One', features: [] }]))
    const { result } = renderHook(useStories, { wrapper })
    await waitFor(() => expect(result.current.stories.map((s) => s.id)).toEqual(['s1']))
    const again = pendingRead()
    api.listStories.mockImplementationOnce(again.fn)
    await act(async () => void result.current.refresh())
    await act(() => wait(80))
    expect(again.aborted()).toBe(true)
    expect(result.current.isLoaded).toBe(true)
    expect(result.current.stories.map((s) => s.id)).toEqual(['s1'])
  })
})
