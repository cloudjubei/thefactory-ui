import { cleanup, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => {
  const handlers = new Map<string, Set<() => void>>()
  return {
    handlers,
    ws: {
      on: (event: string, handler: () => void) => {
        const set = handlers.get(event) ?? new Set()
        handlers.set(event, set)
        set.add(handler)
        return () => {
          set.delete(handler)
        }
      },
    },
    emit: (event: string) => handlers.get(event)?.forEach((h) => h()),
  }
})

vi.mock('../api', () => ({ useApi: () => ({ ws: mocks.ws, wsState: 'open' }) }))

import { onUsageChange } from './usageChangesStore'
import { useUsageChangeBroadcasts } from './useUsageChangeBroadcasts'

afterEach(cleanup)

describe('useUsageChangeBroadcasts', () => {
  it('tells Usage of each broadcast it is given, and of no other', () => {
    const changed = vi.fn()
    const off = onUsageChange(changed)
    renderHook(() => useUsageChangeBroadcasts(['llmConfigs:updated', 'cli:auth-status-changed']))
    mocks.emit('llmConfigs:updated')
    mocks.emit('cli:auth-status-changed')
    mocks.emit('projects:updated')
    expect(changed).toHaveBeenCalledTimes(2)
    off()
  })

  it('stops listening once unmounted', () => {
    const changed = vi.fn()
    const off = onUsageChange(changed)
    const { unmount } = renderHook(() => useUsageChangeBroadcasts(['llmConfigs:updated']))
    unmount()
    mocks.emit('llmConfigs:updated')
    expect(changed).not.toHaveBeenCalled()
    off()
  })
})
