import { cleanup, renderHook, waitFor } from '@testing-library/react'
import { StrictMode, type ReactNode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('../api/signInSessionsApi', () => ({ sendSignInReturn: vi.fn(async () => 'failed') }))

import { sendSignInReturn } from '../api/signInSessionsApi'
import { useSignInReturn } from './useSignInReturn'

const strict = ({ children }: { children: ReactNode }) => <StrictMode>{children}</StrictMode>

afterEach(cleanup)

describe('useSignInReturn', () => {
  it('hands the address over once however often it mounts, and answers how it went', async () => {
    const send = vi.fn(async () => 'signed-in' as const)
    const { result } = renderHook(() => useSignInReturn('http://localhost:5173/a', send), {
      wrapper: strict,
    })
    expect(result.current).toBe('sending')
    await waitFor(() => expect(result.current).toBe('signed-in'))
    const again = renderHook(() => useSignInReturn('http://localhost:5173/a', send))
    await waitFor(() => expect(again.result.current).toBe('signed-in'))
    expect(send).toHaveBeenCalledTimes(1)
  })

  it('says the backend was not reached when sending fails', async () => {
    const send = vi.fn(async () => Promise.reject(new Error('down')))
    const { result } = renderHook(() => useSignInReturn('http://localhost:5173/b', send))
    await waitFor(() => expect(result.current).toBe('unsent'))
  })

  it('sends through the backend’s route by default', async () => {
    const { result } = renderHook(() => useSignInReturn('http://localhost:5173/c'))
    await waitFor(() => expect(result.current).toBe('failed'))
    expect(sendSignInReturn).toHaveBeenCalledWith('http://localhost:5173/c')
  })

  it('takes no answer once it is gone', async () => {
    let answer!: (outcome: 'declined') => void
    const send = vi.fn(() => new Promise<'declined'>((resolve) => (answer = resolve)))
    const { result, unmount } = renderHook(() => useSignInReturn('http://localhost:5173/d', send))
    unmount()
    answer('declined')
    await Promise.resolve()
    expect(result.current).toBe('sending')
  })
})
