import type { ReactNode } from 'react'
import { cleanup, renderHook, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { JiraMoveAskProvider } from '../contexts/JiraMoveAskContext'
import { JiraMoveAskStore } from './jiraMoveAskStore'
import { useJiraMoveAsk } from './useJiraMoveAsk'

const api = vi.hoisted(() => ({ read: vi.fn() }))

vi.mock('../api/jiraMoveAskApi', () => ({ readJiraMoveAsk: api.read }))

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

const IN_PROGRESS = { status: 'In Progress', statusCategory: 'indeterminate' }

function within(store: JiraMoveAskStore) {
  return ({ children }: { children: ReactNode }) => (
    <JiraMoveAskProvider store={store}>{children}</JiraMoveAskProvider>
  )
}

describe('useJiraMoveAsk', () => {
  it('reads where an ask’s move leads through the store it is given', async () => {
    const read = vi.fn(async () => IN_PROGRESS)
    const { result } = renderHook(() => useJiraMoveAsk('a1'), {
      wrapper: within(new JiraMoveAskStore(read)),
    })
    await waitFor(() => expect(result.current).toEqual({ kind: 'ready', to: IN_PROGRESS }))
    expect(read).toHaveBeenCalledWith('a1')
    expect(api.read).not.toHaveBeenCalled()
  })

  it('reads nothing without an ask', () => {
    const read = vi.fn(async () => IN_PROGRESS)
    const { result } = renderHook(() => useJiraMoveAsk(undefined), {
      wrapper: within(new JiraMoveAskStore(read)),
    })
    expect(result.current).toEqual({ kind: 'idle' })
    expect(read).not.toHaveBeenCalled()
  })

  it('reads from the backend by the ask’s id outside any provider', async () => {
    api.read.mockResolvedValue(IN_PROGRESS)
    const { result } = renderHook(() => useJiraMoveAsk('a-backend'))
    await waitFor(() => expect(result.current).toEqual({ kind: 'ready', to: IN_PROGRESS }))
    expect(api.read).toHaveBeenCalledWith('a-backend')
  })

  it('takes an answer naming no status as read, nowhere to show', async () => {
    api.read.mockResolvedValue(undefined)
    const { result } = renderHook(() => useJiraMoveAsk('a-empty'))
    await waitFor(() => expect(result.current).toEqual({ kind: 'ready' }))
  })
})
