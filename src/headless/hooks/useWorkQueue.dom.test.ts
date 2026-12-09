import { Suspense, createElement, startTransition, useLayoutEffect } from 'react'
import { act, cleanup, render, renderHook, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type {
  WorkQueue,
  WorkQueueEntry,
  WorkQueueRead,
  WorkQueueScope,
} from 'thefactory-tools/types'

const api = vi.hoisted(() => ({
  read: vi.fn(),
  add: vi.fn(),
  move: vi.fn(),
  remove: vi.fn(),
  slots: vi.fn(),
}))
vi.mock('../api/workQueueApi', () => ({
  readWorkQueue: api.read,
  addToWorkQueue: api.add,
  moveInWorkQueue: api.move,
  removeFromWorkQueue: api.remove,
  readRunSlots: api.slots,
}))

import { clearSupervisorQueueCaches } from './supervisorQueueCache'
import { useWorkQueue, type UseWorkQueue } from './useWorkQueue'

const SCOPE: WorkQueueScope = { kind: 'project', projectId: 'tools' }
const story = (storyId: string): WorkQueueEntry => ({ kind: 'story', projectId: 'tools', storyId })
const A = story('a')
const B = story('b')
const C = story('c')
const D = story('d')
const queueOf = (...entries: WorkQueueEntry[]): WorkQueue => ({ scope: SCOPE, entries })
const readOf = (
  entries: WorkQueueEntry[],
  extra: Partial<Pick<WorkQueueRead, 'states' | 'titles' | 'wheres' | 'candidates'>> = {},
): WorkQueueRead => ({
  scope: SCOPE,
  entries,
  states: {
    'story:tools/a': {},
    'story:tools/b': {},
    'story:tools/c': { waitingOn: ['Login API'] },
  },
  titles: { 'story:tools/a': 'Alpha' },
  wheres: { 'story:tools/a': 'Tools' },
  candidates: [{ entry: D, title: 'Delta', where: 'Tools' }],
  ...extra,
})
const ids = (view: { rows: { entry: WorkQueueEntry }[] } | undefined) =>
  view?.rows.map((r) => (r.entry.kind === 'story' ? r.entry.storyId : r.entry.groupStoryId))

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (err: unknown) => void
  const promise = new Promise<T>((done, fail) => {
    resolve = done
    reject = fail
  })
  return { promise, resolve, reject }
}

async function mounted(onError = vi.fn()) {
  api.read.mockResolvedValue(readOf([A, B, C]))
  api.slots.mockResolvedValue({ cap: 10, working: 7, waiting: [] })
  const hook = renderHook(() => useWorkQueue(SCOPE, { onError }))
  await waitFor(() => expect(hook.result.current.view?.rows).toHaveLength(3))
  return { ...hook, onError }
}

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
  clearSupervisorQueueCaches()
})

describe('useWorkQueue', () => {
  it('reads the scope’s queue and the run slots', async () => {
    const { result } = await mounted()
    expect(api.read).toHaveBeenCalledWith(SCOPE)
    expect(ids(result.current.view)).toEqual(['a', 'b', 'c'])
    expect(result.current.view?.capLine).toBe('7 of 10 working')
    expect(result.current.loading).toBe(false)
  })

  it('takes each entry’s state and title, and the work it may add, from the read', async () => {
    const { result } = await mounted()
    expect(result.current.view?.rows.map((r) => [r.title, r.where, r.state])).toEqual([
      ['Alpha', 'Tools', 'next'],
      ['b', 'tools', 'next'],
      ['c', 'tools', 'blocked'],
    ])
    expect(result.current.candidates).toEqual([{ entry: D, title: 'Delta', where: 'Tools' }])
  })

  it('shows added work under the title it was offered at once, then reads the queue again for its state', async () => {
    const answer = deferred<WorkQueue>()
    api.add.mockReturnValue(answer.promise)
    const { result } = await mounted()
    act(() => result.current.add(D))
    expect(result.current.view?.rows.at(-1)?.title).toBe('Delta')
    expect(result.current.view?.rows.at(-1)?.where).toBe('Tools')
    expect(result.current.candidates).toEqual([])
    api.read.mockResolvedValue(
      readOf([A, B, C, D], { states: { 'story:tools/d': { running: true } }, candidates: [] }),
    )
    await act(async () => answer.resolve(queueOf(A, B, C, D)))
    await waitFor(() => expect(result.current.view?.rows.at(-1)?.state).toBe('running'))
    expect(api.read).toHaveBeenCalledTimes(2)
    expect(result.current.loading).toBe(false)
  })

  it('keeps what it shows when the read after a change fails or a newer change has started', async () => {
    api.move.mockResolvedValue(queueOf(B, A, C))
    const { result } = await mounted()
    api.read.mockRejectedValue(new Error('down'))
    await act(async () => result.current.moveDown(A))
    expect(ids(result.current.view)).toEqual(['b', 'a', 'c'])
    expect(result.current.error).toBeUndefined()
  })

  it('offers work taken off again', async () => {
    api.remove.mockResolvedValue(queueOf(B, C))
    const { result } = await mounted()
    act(() => result.current.remove(A))
    expect(result.current.candidates).toEqual([
      { entry: D, title: 'Delta', where: 'Tools' },
      { entry: A, title: 'Alpha', where: 'Tools' },
    ])
  })

  it('moves an entry down at once, sends its new place, and keeps the server’s answer', async () => {
    const answer = deferred<WorkQueue>()
    api.move.mockReturnValue(answer.promise)
    const { result } = await mounted()
    act(() => result.current.moveDown(A))
    expect(ids(result.current.view)).toEqual(['b', 'a', 'c'])
    expect(api.move).toHaveBeenCalledWith(SCOPE, A, 1)
    api.read.mockResolvedValue(readOf([B, A, C]))
    await act(async () => answer.resolve(queueOf(B, A, C)))
    expect(ids(result.current.view)).toEqual(['b', 'a', 'c'])
  })

  it('moves an entry up to the place above it', async () => {
    api.move.mockResolvedValue(queueOf(A, C, B))
    const { result } = await mounted()
    api.read.mockResolvedValue(readOf([A, C, B]))
    await act(async () => result.current.moveUp(C))
    expect(api.move).toHaveBeenCalledWith(SCOPE, C, 1)
    expect(ids(result.current.view)).toEqual(['a', 'c', 'b'])
  })

  it('does nothing for a move past either end', async () => {
    const { result } = await mounted()
    act(() => {
      result.current.moveUp(A)
      result.current.moveDown(C)
    })
    expect(api.move).not.toHaveBeenCalled()
    expect(ids(result.current.view)).toEqual(['a', 'b', 'c'])
  })

  it('takes a refused move back and says why', async () => {
    const answer = deferred<WorkQueue>()
    api.move.mockReturnValue(answer.promise)
    const { result, onError } = await mounted()
    act(() => result.current.moveDown(B))
    expect(ids(result.current.view)).toEqual(['a', 'c', 'b'])
    await act(async () => answer.reject(new Error('Conflict')))
    expect(ids(result.current.view)).toEqual(['a', 'b', 'c'])
    expect(onError).toHaveBeenCalledWith('Conflict')
  })

  it('adds an entry at once, last unless a place is named, and never queues the same work twice', async () => {
    api.add.mockResolvedValue(queueOf(A, B, C, D))
    const { result } = await mounted()
    api.read.mockResolvedValue(readOf([A, B, C, D]))
    act(() => result.current.add(D))
    expect(ids(result.current.view)).toEqual(['a', 'b', 'c', 'd'])
    expect(api.add).toHaveBeenCalledWith(SCOPE, D, undefined)
    await act(async () => {})
    act(() => result.current.add(D))
    expect(api.add).toHaveBeenCalledTimes(1)
  })

  it('removes an entry at once and puts it back when the server refuses', async () => {
    const answer = deferred<WorkQueue>()
    api.remove.mockReturnValue(answer.promise)
    const { result, onError } = await mounted()
    act(() => result.current.remove(B))
    expect(ids(result.current.view)).toEqual(['a', 'c'])
    expect(api.remove).toHaveBeenCalledWith(SCOPE, B)
    await act(async () => answer.reject(new Error('Gone')))
    expect(ids(result.current.view)).toEqual(['a', 'b', 'c'])
    expect(onError).toHaveBeenCalledWith('Gone')
  })

  it('reads nothing without a scope', () => {
    const { result } = renderHook(() => useWorkQueue(undefined))
    expect(api.read).not.toHaveBeenCalled()
    expect(result.current.view).toBeUndefined()
    expect(result.current.candidates).toEqual([])
  })

  it('says why the queue could not be read', async () => {
    api.read.mockRejectedValue(new Error('Gone away'))
    api.slots.mockResolvedValue({ cap: 10, working: 0, waiting: [] })
    const { result } = renderHook(() => useWorkQueue(SCOPE))
    await waitFor(() => expect(result.current.error).toBe('Gone away'))
    expect(result.current.loading).toBe(false)
  })
})

const SCOPE_PROPS: { scope: WorkQueueScope } = { scope: SCOPE }
const OTHER: WorkQueueScope = { kind: 'group', groupId: 'factory' }

function remounted(scope: WorkQueueScope = SCOPE) {
  const read = deferred<WorkQueueRead>()
  api.read.mockReturnValue(read.promise)
  const hook = renderHook(() => useWorkQueue(scope))
  return { ...hook, read }
}

describe('useWorkQueue — kept across views', () => {
  it('shows the scope’s last read at once on a remount, without loading, while it reads again', async () => {
    const first = await mounted()
    first.unmount()
    const { result } = remounted()
    expect(ids(result.current.view)).toEqual(['a', 'b', 'c'])
    expect(result.current.view?.capLine).toBe('7 of 10 working')
    expect(result.current.candidates).toEqual([{ entry: D, title: 'Delta', where: 'Tools' }])
    expect(result.current.loading).toBe(false)
    expect(api.read).toHaveBeenCalledTimes(2)
  })

  it('replaces the kept view with the fresh read', async () => {
    const first = await mounted()
    first.unmount()
    const { result, read } = remounted()
    await act(async () => read.resolve(readOf([C, A])))
    expect(ids(result.current.view)).toEqual(['c', 'a'])
    expect(result.current.loading).toBe(false)
  })

  it('keeps work added a moment ago through a remount', async () => {
    api.add.mockReturnValue(deferred<WorkQueue>().promise)
    const first = await mounted()
    act(() => first.result.current.add(D))
    first.unmount()
    const { result } = remounted()
    expect(ids(result.current.view)).toEqual(['a', 'b', 'c', 'd'])
    expect(result.current.view?.rows.at(-1)?.title).toBe('Delta')
  })

  it('keeps the server’s answer to a change through a remount', async () => {
    const answer = deferred<WorkQueue>()
    api.move.mockReturnValue(answer.promise)
    const first = await mounted()
    act(() => first.result.current.moveDown(A))
    api.read.mockReturnValue(deferred<WorkQueueRead>().promise)
    await act(async () => answer.resolve(queueOf(B, A, C)))
    first.unmount()
    const { result } = remounted()
    expect(ids(result.current.view)).toEqual(['b', 'a', 'c'])
  })

  it('takes a refused change back from what a remount shows too', async () => {
    const answer = deferred<WorkQueue>()
    api.add.mockReturnValue(answer.promise)
    const first = await mounted()
    act(() => first.result.current.add(D))
    await act(async () => answer.reject(new Error('Full')))
    first.unmount()
    const { result } = remounted()
    expect(ids(result.current.view)).toEqual(['a', 'b', 'c'])
  })

  it('takes a change refused after its view closed back from what a remount shows', async () => {
    const answer = deferred<WorkQueue>()
    api.add.mockReturnValue(answer.promise)
    const first = await mounted()
    act(() => first.result.current.add(D))
    first.unmount()
    await act(async () => answer.reject(new Error('Full')))
    const { result } = remounted()
    expect(ids(result.current.view)).toEqual(['a', 'b', 'c'])
  })

  it('shows nothing for a scope never read, and loads it', async () => {
    const first = await mounted()
    first.unmount()
    const { result } = remounted(OTHER)
    expect(result.current.view).toBeUndefined()
    expect(result.current.loading).toBe(true)
  })

  it('shows each scope’s own last read when the scope changes, never another’s', async () => {
    api.read.mockResolvedValue(readOf([A, B, C]))
    api.slots.mockResolvedValue({ cap: 10, working: 7, waiting: [] })
    const { result, rerender } = renderHook(({ scope }) => useWorkQueue(scope), {
      initialProps: SCOPE_PROPS,
    })
    await waitFor(() => expect(result.current.view?.rows).toHaveLength(3))
    const other = deferred<WorkQueueRead>()
    api.read.mockReturnValue(other.promise)
    rerender({ scope: OTHER })
    expect(result.current.view).toBeUndefined()
    await act(async () => other.resolve({ ...readOf([B]), scope: OTHER }))
    expect(ids(result.current.view)).toEqual(['b'])
    api.read.mockReturnValue(deferred<WorkQueueRead>().promise)
    rerender({ scope: SCOPE })
    expect(ids(result.current.view)).toEqual(['a', 'b', 'c'])
    expect(result.current.loading).toBe(false)
  })

  it('reads again quietly over the kept view when asked to refresh', async () => {
    const first = await mounted()
    first.unmount()
    const { result, read } = remounted()
    act(() => result.current.refresh())
    expect(ids(result.current.view)).toEqual(['a', 'b', 'c'])
    await act(async () => read.resolve(readOf([B, C])))
    await waitFor(() => expect(ids(result.current.view)).toEqual(['b', 'c']))
  })
})

describe('useWorkQueue — changes go to the scope on screen', () => {
  it('changes the queue shown even when a render that never showed moved to another scope', async () => {
    api.read.mockResolvedValue(readOf([A, B, C]))
    api.slots.mockResolvedValue({ cap: 10, working: 7, waiting: [] })
    api.remove.mockReturnValue(deferred<WorkQueue>().promise)
    const onScreen: { current?: UseWorkQueue } = {}
    const never = new Promise<never>(() => {})
    function Probe({ scope, hold }: { scope: WorkQueueScope; hold: boolean }) {
      const queue = useWorkQueue(scope)
      useLayoutEffect(() => {
        onScreen.current = queue
      })
      if (hold) throw never
      return null
    }
    const page = (scope: WorkQueueScope, hold: boolean) =>
      createElement(Suspense, { fallback: null }, createElement(Probe, { scope, hold }))
    const { rerender } = render(page(SCOPE, false))
    await waitFor(() => expect(onScreen.current?.view?.rows).toHaveLength(3))
    act(() => startTransition(() => rerender(page({ kind: 'project', projectId: 'other' }, true))))
    act(() => onScreen.current?.remove(B))
    expect(api.remove).toHaveBeenCalledTimes(1)
    expect(api.remove).toHaveBeenCalledWith(SCOPE, B)
  })
})
