import { Suspense, createElement, startTransition, useLayoutEffect } from 'react'
import { act, cleanup, render, renderHook, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ProcessRunModel, WorkQueueScope } from 'thefactory-tools/types'
import type { SupervisorRecord } from '../utils/supervisorPanelTypes'

const api = vi.hoisted(() => ({
  read: vi.fn(),
  set: vi.fn(),
  stops: vi.fn(),
  fallback: vi.fn(),
  undo: vi.fn(),
}))
vi.mock('../api/supervisorApi', () => ({
  readSupervisor: api.read,
  switchSupervisor: api.set,
  readScopeStops: api.stops,
  setSupervisorFallback: api.fallback,
  undoSupervisorAction: api.undo,
}))

import { clearSupervisorQueueCaches } from './supervisorQueueCache'
import { useSupervisor, type UseSupervisor } from './useSupervisor'

const SCOPE: WorkQueueScope = { kind: 'group', groupId: 'factory' }
const OFF: SupervisorRecord = { scope: SCOPE, enabled: false, agent: true, actions: [] }
const ON: SupervisorRecord = { ...OFF, enabled: true }

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (err: unknown) => void
  const promise = new Promise<T>((done, fail) => {
    resolve = done
    reject = fail
  })
  return { promise, resolve, reject }
}

async function mounted(record: SupervisorRecord = OFF, onError = vi.fn()) {
  api.read.mockResolvedValue(record)
  api.stops.mockResolvedValue([])
  const hook = renderHook(() => useSupervisor(record.scope, { onError }))
  await waitFor(() => expect(hook.result.current.view).toBeDefined())
  return { ...hook, onError }
}

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
  clearSupervisorQueueCaches()
})

describe('useSupervisor', () => {
  it('reads the scope’s supervisor and its stops', async () => {
    const { result } = await mounted()
    expect(api.read).toHaveBeenCalledWith(SCOPE)
    expect(api.stops).toHaveBeenCalledWith(SCOPE)
    expect(result.current.view?.enabled).toBe(false)
  })

  it('switches on at once, sends it, and keeps the record the server answers', async () => {
    const answer = deferred<SupervisorRecord>()
    api.set.mockReturnValue(answer.promise)
    const { result } = await mounted()
    act(() => result.current.setEnabled(true))
    expect(result.current.view?.enabled).toBe(true)
    expect(api.set).toHaveBeenCalledWith(SCOPE, true)
    await act(async () => answer.resolve(ON))
    expect(result.current.view?.enabled).toBe(true)
  })

  it('switches off from on', async () => {
    api.set.mockResolvedValue(OFF)
    const { result } = await mounted(ON)
    await act(async () => result.current.toggle())
    expect(api.set).toHaveBeenCalledWith(SCOPE, false)
    expect(result.current.view?.enabled).toBe(false)
  })

  it('sends nothing when it is already where it is asked to be', async () => {
    const { result } = await mounted(ON)
    act(() => result.current.setEnabled(true))
    expect(api.set).not.toHaveBeenCalled()
  })

  it('takes a refused switch back and says why', async () => {
    const answer = deferred<SupervisorRecord>()
    api.set.mockReturnValue(answer.promise)
    const { result, onError } = await mounted()
    act(() => result.current.setEnabled(true))
    await act(async () => answer.reject(new Error('Nope')))
    expect(result.current.view?.enabled).toBe(false)
    expect(onError).toHaveBeenCalledWith('Nope')
  })

  it('reads nothing without a scope', () => {
    const { result } = renderHook(() => useSupervisor(undefined))
    expect(api.read).not.toHaveBeenCalled()
    expect(result.current.view).toBeUndefined()
  })
})

const OVERSEER: SupervisorRecord = { ...OFF, scope: { kind: 'overseer' } }
const CODEX: ProcessRunModel = { runner: 'cli', cli: 'codex', model: 'gpt-5' }
const WITH_CODEX: SupervisorRecord = { ...OVERSEER, fallbackModel: CODEX }

describe('useSupervisor — the Overseer’s fallback model', () => {
  it('sets it at once, sends it, and keeps the record the server answers', async () => {
    const answer = deferred<SupervisorRecord>()
    api.fallback.mockReturnValue(answer.promise)
    const { result } = await mounted(OVERSEER)
    act(() => result.current.setFallbackModel(CODEX))
    expect(result.current.view?.fallback?.model).toEqual(CODEX)
    expect(api.fallback).toHaveBeenCalledWith(CODEX)
    await act(async () => answer.resolve(WITH_CODEX))
    expect(result.current.view?.fallback?.model).toEqual(CODEX)
  })

  it('clears it at once', async () => {
    api.fallback.mockResolvedValue(OVERSEER)
    const { result } = await mounted(WITH_CODEX)
    act(() => result.current.setFallbackModel(null))
    expect(result.current.view?.fallback?.model).toBeUndefined()
    expect(api.fallback).toHaveBeenCalledWith(null)
    await act(async () => {})
    expect(result.current.view?.fallback?.model).toBeUndefined()
  })

  it('takes a refused pick back and says why', async () => {
    const answer = deferred<SupervisorRecord>()
    api.fallback.mockReturnValue(answer.promise)
    const { result, onError } = await mounted(WITH_CODEX)
    act(() => result.current.setFallbackModel({ runner: 'api' }))
    expect(result.current.view?.fallback?.model).toEqual({ runner: 'api' })
    await act(async () => answer.reject(new Error('No such model')))
    expect(result.current.view?.fallback?.model).toEqual(CODEX)
    expect(onError).toHaveBeenCalledWith('No such model')
  })

  it('keeps the latest pick when an earlier answer comes back after it', async () => {
    const first = deferred<SupervisorRecord>()
    const second = deferred<SupervisorRecord>()
    api.fallback.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise)
    const { result, onError } = await mounted(OVERSEER)
    act(() => result.current.setFallbackModel(CODEX))
    act(() => result.current.setFallbackModel({ runner: 'api' }))
    await act(async () => first.reject(new Error('Late')))
    expect(result.current.view?.fallback?.model).toEqual({ runner: 'api' })
    expect(onError).toHaveBeenCalledWith('Late')
  })

  it('sends nothing for the model already set', async () => {
    const { result } = await mounted(WITH_CODEX)
    act(() => result.current.setFallbackModel({ ...CODEX }))
    expect(api.fallback).not.toHaveBeenCalled()
  })

  it('sends nothing outside the Overseer', async () => {
    const { result } = await mounted(OFF)
    act(() => result.current.setFallbackModel(CODEX))
    expect(api.fallback).not.toHaveBeenCalled()
    expect(result.current.view?.fallback).toBeUndefined()
  })
})

const SCOPE_PROPS: { scope: WorkQueueScope } = { scope: SCOPE }
const PROJECT: SupervisorRecord = { ...OFF, scope: { kind: 'project', projectId: 'factory' } }

function remounted(scope: WorkQueueScope = SCOPE) {
  const read = deferred<SupervisorRecord>()
  api.read.mockReturnValue(read.promise)
  const hook = renderHook(() => useSupervisor(scope))
  return { ...hook, read }
}

const ANSWERED: SupervisorRecord = {
  ...ON,
  actions: [
    {
      id: 'fa-1',
      at: 1_000,
      kind: 'full-auto',
      what: 'Declined',
      runId: 'run-1',
      fullAuto: {
        stopKind: 'permission',
        decision: 'act',
        answer: { choice: 'decline', note: 'Nothing to prove.' },
        why: 'Every test would skip.',
        evidence: [],
        checks: [],
        targetKey: 'run-1:permission:decline',
      },
    },
  ],
}

describe('useSupervisor — undoing a full-auto answer', () => {
  it('shows it undone at once, sends it, and keeps the record the server answers', async () => {
    const answer = deferred<SupervisorRecord>()
    api.undo.mockReturnValue(answer.promise)
    const { result } = await mounted(ANSWERED)
    expect(result.current.view?.fullAuto[0]?.undo).toBe('available')
    act(() => result.current.undo('fa-1'))
    expect(result.current.view?.fullAuto[0]?.undo).toBe('undone')
    expect(api.undo).toHaveBeenCalledWith(SCOPE, 'fa-1')
    const undone = { ...ANSWERED, actions: [{ ...ANSWERED.actions[0]!, undoneAt: 2_000 }] }
    await act(async () => answer.resolve(undone))
    expect(result.current.view?.fullAuto[0]).toMatchObject({ undo: 'undone', undoneAt: 2_000 })
  })

  it('takes a refused undo back and says why', async () => {
    api.undo.mockRejectedValue(new Error('Only an answer full auto gave can be undone.'))
    const { result, onError } = await mounted(ANSWERED)
    await act(async () => result.current.undo('fa-1'))
    expect(result.current.view?.fullAuto[0]?.undo).toBe('available')
    expect(onError).toHaveBeenCalledWith('Only an answer full auto gave can be undone.')
  })

  it('sends nothing for an answer already undone, one not full auto’s, or one it does not know', async () => {
    const { result } = await mounted({
      ...ANSWERED,
      actions: [
        { ...ANSWERED.actions[0]!, undoneAt: 2_000 },
        { id: 'plain', at: 3_000, kind: 'answered', what: 'Retried' },
      ],
    })
    act(() => result.current.undo('fa-1'))
    act(() => result.current.undo('plain'))
    act(() => result.current.undo('missing'))
    expect(api.undo).not.toHaveBeenCalled()
  })

  it('sends one undo for two clicks', async () => {
    api.undo.mockReturnValue(new Promise(() => {}))
    const { result } = await mounted(ANSWERED)
    act(() => {
      result.current.undo('fa-1')
      result.current.undo('fa-1')
    })
    expect(api.undo).toHaveBeenCalledTimes(1)
  })
})

describe('useSupervisor — kept across views', () => {
  it('shows the scope’s last read at once on a remount, without loading, while it reads again', async () => {
    const first = await mounted(ON)
    first.unmount()
    const { result } = remounted()
    expect(result.current.view?.enabled).toBe(true)
    expect(result.current.loading).toBe(false)
    expect(api.read).toHaveBeenCalledTimes(2)
  })

  it('replaces the kept view with the fresh read', async () => {
    const first = await mounted(ON)
    first.unmount()
    const { result, read } = remounted()
    await act(async () => read.resolve(OFF))
    expect(result.current.view?.enabled).toBe(false)
    expect(result.current.loading).toBe(false)
  })

  it('keeps a switch made a moment ago through a remount', async () => {
    api.set.mockReturnValue(deferred<SupervisorRecord>().promise)
    const first = await mounted()
    act(() => first.result.current.setEnabled(true))
    first.unmount()
    const { result } = remounted()
    expect(result.current.view?.enabled).toBe(true)
  })

  it('keeps the server’s answer to a switch through a remount', async () => {
    api.set.mockResolvedValue(ON)
    const first = await mounted()
    await act(async () => first.result.current.setEnabled(true))
    first.unmount()
    const { result } = remounted()
    expect(result.current.view?.enabled).toBe(true)
  })

  it('takes a refused switch back from what a remount shows too', async () => {
    const answer = deferred<SupervisorRecord>()
    api.set.mockReturnValue(answer.promise)
    const first = await mounted()
    act(() => first.result.current.setEnabled(true))
    first.unmount()
    await act(async () => answer.reject(new Error('Nope')))
    const { result } = remounted()
    expect(result.current.view?.enabled).toBe(false)
  })

  it('keeps a fallback model picked a moment ago through a remount, and takes it back when refused', async () => {
    const answer = deferred<SupervisorRecord>()
    api.fallback.mockReturnValue(answer.promise)
    const first = await mounted(OVERSEER)
    act(() => first.result.current.setFallbackModel(CODEX))
    first.unmount()
    const second = remounted(OVERSEER.scope)
    expect(second.result.current.view?.fallback?.model).toEqual(CODEX)
    second.unmount()
    await act(async () => answer.reject(new Error('No such model')))
    const { result } = remounted(OVERSEER.scope)
    expect(result.current.view?.fallback?.model).toBeUndefined()
  })

  it('shows nothing for a scope never read, and loads it', async () => {
    const first = await mounted(ON)
    first.unmount()
    const { result } = remounted(PROJECT.scope)
    expect(result.current.view).toBeUndefined()
    expect(result.current.loading).toBe(true)
  })

  it('shows each scope’s own last read when the scope changes, never another’s', async () => {
    api.read.mockResolvedValue(ON)
    api.stops.mockResolvedValue([])
    const { result, rerender } = renderHook(({ scope }) => useSupervisor(scope), {
      initialProps: SCOPE_PROPS,
    })
    await waitFor(() => expect(result.current.view?.enabled).toBe(true))
    const other = deferred<SupervisorRecord>()
    api.read.mockReturnValue(other.promise)
    rerender({ scope: PROJECT.scope })
    expect(result.current.view).toBeUndefined()
    await act(async () => other.resolve(PROJECT))
    expect(result.current.view?.enabled).toBe(false)
    api.read.mockReturnValue(deferred<SupervisorRecord>().promise)
    rerender({ scope: SCOPE })
    expect(result.current.view?.enabled).toBe(true)
    expect(result.current.loading).toBe(false)
  })

  it('keeps a switch’s answer to its own scope when the scope changed meanwhile', async () => {
    const answer = deferred<SupervisorRecord>()
    api.set.mockReturnValue(answer.promise)
    api.read.mockResolvedValue(OFF)
    api.stops.mockResolvedValue([])
    const { result, rerender } = renderHook(({ scope }) => useSupervisor(scope), {
      initialProps: SCOPE_PROPS,
    })
    await waitFor(() => expect(result.current.view).toBeDefined())
    act(() => result.current.setEnabled(true))
    api.read.mockResolvedValue(PROJECT)
    rerender({ scope: PROJECT.scope })
    await waitFor(() => expect(result.current.view).toBeDefined())
    await act(async () => answer.resolve(ON))
    expect(result.current.view?.enabled).toBe(false)
    api.read.mockReturnValue(deferred<SupervisorRecord>().promise)
    rerender({ scope: SCOPE })
    expect(result.current.view?.enabled).toBe(true)
  })
})

const OTHER: WorkQueueScope = { kind: 'project', projectId: 'other' }

describe('useSupervisor — writes go to the scope on screen', () => {
  it('writes nothing from a switch drawn for a scope no longer shown', async () => {
    api.read.mockResolvedValue(OFF)
    api.stops.mockResolvedValue([])
    const { result, rerender } = renderHook(({ scope }) => useSupervisor(scope), {
      initialProps: SCOPE_PROPS,
    })
    await waitFor(() => expect(result.current.view).toBeDefined())
    const drawnForGroup = result.current.setEnabled
    rerender({ scope: OTHER })
    await waitFor(() => expect(result.current.view).toBeDefined())
    act(() => drawnForGroup(true))
    expect(api.set).not.toHaveBeenCalled()
  })

  it('writes to the scope shown even when a render that never showed moved to another', async () => {
    api.read.mockResolvedValue(OFF)
    api.stops.mockResolvedValue([])
    api.set.mockReturnValue(deferred<SupervisorRecord>().promise)
    const onScreen: { current?: UseSupervisor } = {}
    const never = new Promise<never>(() => {})
    function Probe({ scope, hold }: { scope: WorkQueueScope; hold: boolean }) {
      const supervisor = useSupervisor(scope)
      useLayoutEffect(() => {
        onScreen.current = supervisor
      })
      if (hold) throw never
      return null
    }
    const page = (scope: WorkQueueScope, hold: boolean) =>
      createElement(Suspense, { fallback: null }, createElement(Probe, { scope, hold }))
    const { rerender } = render(page(SCOPE, false))
    await waitFor(() => expect(onScreen.current?.view).toBeDefined())
    act(() => startTransition(() => rerender(page(OTHER, true))))
    act(() => onScreen.current?.setEnabled(true))
    expect(api.set).toHaveBeenCalledTimes(1)
    expect(api.set).toHaveBeenCalledWith(SCOPE, true)
  })

  it('sends one write for two clicks before the screen redraws', async () => {
    api.set.mockReturnValue(deferred<SupervisorRecord>().promise)
    const { result } = await mounted()
    const drawn = result.current.setEnabled
    act(() => {
      drawn(true)
      drawn(true)
    })
    expect(api.set).toHaveBeenCalledTimes(1)
  })

  it('keeps a switch’s answer over a read that was on its way when it was sent', async () => {
    const answer = deferred<SupervisorRecord>()
    api.set.mockReturnValue(answer.promise)
    const { result } = await mounted()
    const stale = deferred<SupervisorRecord>()
    api.read.mockReturnValueOnce(stale.promise)
    act(() => result.current.refresh())
    act(() => result.current.setEnabled(true))
    await act(async () => answer.resolve(ON))
    api.read.mockResolvedValue(ON)
    await act(async () => stale.resolve(OFF))
    expect(result.current.view?.enabled).toBe(true)
  })

  it('reads once more after the read on its way rather than stacking reads', async () => {
    const { result } = await mounted()
    const slow = deferred<SupervisorRecord>()
    api.read.mockReturnValueOnce(slow.promise)
    act(() => {
      result.current.refresh()
      result.current.refresh()
      result.current.refresh()
    })
    expect(api.read).toHaveBeenCalledTimes(2)
    api.read.mockResolvedValue(ON)
    await act(async () => slow.resolve(OFF))
    await waitFor(() => expect(result.current.view?.enabled).toBe(true))
    expect(api.read).toHaveBeenCalledTimes(3)
  })
})
