import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  save: vi.fn(),
  pull: vi.fn(),
  remove: vi.fn(),
  announce: vi.fn(),
}))

vi.mock('../api/generated', () => ({
  addProviderBillingKey: mocks.save,
  pullProviderBillingKey: mocks.pull,
  removeProviderBillingKey: mocks.remove,
}))
vi.mock('./usageChangesStore', () => ({ announceUsageChange: mocks.announce }))

import type { ProviderBillingRow } from '../utils/providerBillingTypes'
import { useProviderBilling } from './useProviderBilling'

const NOW = Date.parse('2026-12-21T12:00:00.000Z')
const none: ProviderBillingRow = {
  id: 'none:cursor',
  provider: 'cursor',
  covers: { signIns: ['c1'], apiKeys: [] },
  state: 'none',
  countedThisMonthMicroUSD: 0,
}
const saved: ProviderBillingRow = {
  ...none,
  id: 'key-1',
  state: 'saved',
  pulledAt: '2026-12-21T11:59:00.000Z',
}

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (err: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

const refusal = {
  isAxiosError: true,
  response: { status: 422, data: { error: 'Cursor refused this key: 401 Unauthorized.' } },
}

beforeEach(() => vi.clearAllMocks())
afterEach(cleanup)

describe('useProviderBilling', () => {
  it('shows checking at once, and keeps it until Usage reads the saved row', async () => {
    const answer = deferred<ProviderBillingRow>()
    mocks.save.mockReturnValue(answer.promise)
    const hook = renderHook(({ rows }) => useProviderBilling(rows, NOW), {
      initialProps: { rows: [none] },
    })
    let saving!: Promise<void>
    act(() => {
      saving = hook.result.current.save('cursor', 'key_abc')
    })
    expect(mocks.save).toHaveBeenCalledWith({
      body: { provider: 'cursor', key: 'key_abc' },
      throwOnError: true,
    })
    expect(hook.result.current.rows[0]?.state).toBe('checking')
    await act(async () => {
      answer.resolve(saved)
      await saving
    })
    expect(mocks.announce).toHaveBeenCalled()
    expect(hook.result.current.rows[0]?.state).toBe('checking')
    hook.rerender({ rows: [saved] })
    expect(hook.result.current.rows[0]?.state).toBe('pulled')
  })

  it('reads a refused key as refused, and any other failure as an error', async () => {
    mocks.save.mockRejectedValueOnce(refusal)
    const hook = renderHook(() => useProviderBilling([none], NOW))
    await act(() => hook.result.current.save('cursor', 'bad'))
    expect(hook.result.current.rows[0]).toMatchObject({
      state: 'refused',
      note: 'Cursor refused this key: 401 Unauthorized.',
    })
    expect(hook.result.current.errors.cursor).toBeUndefined()
    mocks.save.mockRejectedValueOnce(new Error('down'))
    await act(() => hook.result.current.save('cursor', 'bad'))
    expect(hook.result.current.rows[0]?.state).toBe('none')
    expect(hook.result.current.errors.cursor).toBe('down')
  })

  it('shows the backend’s words when the same key is saved twice (409)', async () => {
    mocks.save.mockRejectedValueOnce({
      isAxiosError: true,
      response: { status: 409, data: { error: 'This key is already saved' } },
    })
    const hook = renderHook(() => useProviderBilling([saved], NOW))
    await act(() => hook.result.current.save('cursor', 'key_abc'))
    expect(hook.result.current.rows[0]).toMatchObject({
      askKey: true,
      note: 'This key is already saved',
    })
  })

  it('shows no key at once on remove, and brings the key back when refused', async () => {
    const answer = deferred<void>()
    mocks.remove.mockReturnValue(answer.promise)
    const hook = renderHook(() => useProviderBilling([saved], NOW))
    let removing!: Promise<void>
    act(() => {
      removing = hook.result.current.remove('cursor', 'key-1')
    })
    expect(mocks.remove).toHaveBeenCalledWith({ path: { id: 'key-1' }, throwOnError: true })
    expect(hook.result.current.rows[0]?.state).toBe('none')
    await act(async () => {
      answer.reject(new Error('no'))
      await removing
    })
    expect(hook.result.current.rows[0]?.state).toBe('pulled')
    expect(hook.result.current.errors.cursor).toBe('no')
  })

  it('pulls, marking the account pulling meanwhile', async () => {
    const answer = deferred<ProviderBillingRow>()
    mocks.pull.mockReturnValue(answer.promise)
    const hook = renderHook(() => useProviderBilling([saved], NOW))
    let pulling!: Promise<void>
    act(() => {
      pulling = hook.result.current.pull('cursor', 'key-1')
    })
    expect(mocks.pull).toHaveBeenCalledWith({ path: { id: 'key-1' }, throwOnError: true })
    expect(hook.result.current.pulling.cursor).toBe(true)
    await act(async () => {
      answer.resolve(saved)
      await pulling
    })
    expect(hook.result.current.pulling.cursor).toBe(false)
    expect(mocks.announce).toHaveBeenCalled()
  })
})
