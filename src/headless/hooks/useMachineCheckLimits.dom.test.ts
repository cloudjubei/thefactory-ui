import { act, cleanup, renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  token: 'token' as string | null,
  getMachineCheckLimits: vi.fn(),
  putMachineCheckLimits: vi.fn(),
}))
vi.mock('../api/AuthContext', () => ({ useAuth: () => ({ token: mocks.token }) }))
vi.mock('../api/generated', () => ({
  getMachineCheckLimits: mocks.getMachineCheckLimits,
  putMachineCheckLimits: mocks.putMachineCheckLimits,
}))

import type { MachineCheckLimits } from '../utils/machineCheckLimitsTypes'
import { useMachineCheckLimits } from './useMachineCheckLimits'

const HELD: MachineCheckLimits = {
  heavyAtOnce: { value: 2, default: 2, source: 'default' },
  testMemoryMb: { value: 6144, default: 6144, source: 'default' },
  loadPerCore: { value: 1.5, default: 1.5, source: 'default' },
  loadWaitMaxMs: { value: 600_000, default: 600_000, source: 'default' },
  timeLimitFactor: { value: 2, default: 1, source: 'saved' },
  learnedLimitCapFactor: { value: 3, default: 3, source: 'default' },
}

beforeEach(() => {
  mocks.token = 'token'
  mocks.getMachineCheckLimits.mockReset().mockResolvedValue({ data: HELD })
  mocks.putMachineCheckLimits.mockReset()
})
afterEach(cleanup)

describe('useMachineCheckLimits', () => {
  it('reads nothing until signed in', () => {
    mocks.token = null
    const { result } = renderHook(() => useMachineCheckLimits())
    expect(mocks.getMachineCheckLimits).not.toHaveBeenCalled()
    expect(result.current).toMatchObject({ rows: [], loading: true })
  })

  it('reads the limits and draws a row per limit', async () => {
    const { result } = renderHook(() => useMachineCheckLimits())
    await waitFor(() => expect(result.current.rows).toHaveLength(6))
    expect(result.current.loading).toBe(false)
    expect(result.current.rows[4]).toMatchObject({ key: 'timeLimitFactor', canReset: true })
  })

  it('types, saves at once and resets through the store', async () => {
    mocks.putMachineCheckLimits.mockReturnValue(new Promise(() => undefined))
    const { result } = renderHook(() => useMachineCheckLimits())
    await waitFor(() => expect(result.current.rows).toHaveLength(6))
    act(() => result.current.onChange('heavyAtOnce', '3'))
    expect(result.current.rows[0]).toMatchObject({ text: '3', canSave: true })
    act(() => result.current.onSave('heavyAtOnce'))
    expect(result.current.rows[0]).toMatchObject({
      valueText: '3',
      source: 'saved',
      saving: true,
    })
    act(() => result.current.onReset('timeLimitFactor'))
    expect(result.current.rows[4]).toMatchObject({ valueText: '1×', source: 'default' })
    expect(mocks.putMachineCheckLimits).toHaveBeenCalledWith({
      body: { timeLimitFactor: null },
      throwOnError: true,
    })
  })
})
