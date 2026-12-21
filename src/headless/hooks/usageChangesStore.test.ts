import { describe, expect, it, vi } from 'vitest'

import { announceUsageChange, onUsageChange } from './usageChangesStore'

describe('usage changes on this device', () => {
  it('tells every listener of a change', () => {
    const a = vi.fn()
    const b = vi.fn()
    const offA = onUsageChange(a)
    const offB = onUsageChange(b)
    announceUsageChange()
    expect(a).toHaveBeenCalledTimes(1)
    expect(b).toHaveBeenCalledTimes(1)
    offA()
    offB()
  })

  it('stops telling a listener once it unsubscribes', () => {
    const a = vi.fn()
    onUsageChange(a)()
    announceUsageChange()
    expect(a).not.toHaveBeenCalled()
  })
})
