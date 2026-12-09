import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { checkProviderConnection } from '../api/providerConnectionCheckApi'
import { useNpmConnectionChecks } from './useNpmConnectionChecks'

vi.mock('../api/providerConnectionCheckApi', () => ({ checkProviderConnection: vi.fn() }))

const check = vi.mocked(checkProviderConnection)

afterEach(() => {
  cleanup()
  check.mockReset()
})

describe('useNpmConnectionChecks', () => {
  it('shows a check on its way at once, then what the registry said and when', async () => {
    let answer: (value: { ok: true; username: string }) => void = () => {}
    check.mockReturnValueOnce(new Promise((resolve) => (answer = resolve)))
    const { result } = renderHook(() => useNpmConnectionChecks(() => 1000))
    let going: Promise<void> = Promise.resolve()
    act(() => {
      going = result.current.check('c1')
    })
    expect(result.current.checks).toEqual({ c1: { state: 'checking' } })
    await act(async () => {
      answer({ ok: true, username: 'kc' })
      await going
    })
    expect(check).toHaveBeenCalledWith('c1')
    expect(result.current.checks).toEqual({
      c1: { state: 'done', result: { ok: true, username: 'kc' }, at: 1000 },
    })
  })

  it('keeps why it could not ask, and asks once at a time per connection', async () => {
    check.mockRejectedValueOnce(new Error('offline'))
    const { result } = renderHook(() => useNpmConnectionChecks(() => 0))
    await act(async () => {
      const first = result.current.check('c2')
      await result.current.check('c2')
      await first
    })
    expect(check).toHaveBeenCalledTimes(1)
    expect(result.current.checks.c2).toEqual({ state: 'failed', error: 'offline' })
  })
})
