import { cleanup, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({ useUsageView: vi.fn() }))
vi.mock('./useUsageView', () => ({ useUsageView: mocks.useUsageView }))

import { useProviderBillingLine } from './useProviderBillingLine'

const row = {
  id: 'key-anthropic',
  provider: 'anthropic' as const,
  covers: { signIns: [], apiKeys: ['cfg-1'] },
  state: 'stopped-working' as const,
  stoppedOn: '2026-12-19',
  countedThisMonthMicroUSD: 0,
}

afterEach(cleanup)

describe('useProviderBillingLine', () => {
  it('reads every scope’s usage and words the line of the account covering the credential', () => {
    mocks.useUsageView.mockReturnValue({ view: { providerBilling: [row] } })
    const { result } = renderHook(() => useProviderBillingLine('cfg-1', '2026-12-21'))
    expect(mocks.useUsageView).toHaveBeenCalledWith('all', '30d')
    expect(result.current).toEqual({
      provider: 'Anthropic',
      state: 'stopped-working',
      stateChip: 'key stopped working',
      tone: 'stuck',
      text: 'Counted from Overseer’s own calls since the key stopped working on 19 Dec.',
    })
  })

  it('is absent before the view is read, and for a credential no account covers', () => {
    mocks.useUsageView.mockReturnValue({ view: undefined })
    expect(renderHook(() => useProviderBillingLine('cfg-1')).result.current).toBeUndefined()
    mocks.useUsageView.mockReturnValue({ view: { providerBilling: [row] } })
    expect(renderHook(() => useProviderBillingLine('cfg-2')).result.current).toBeUndefined()
  })
})
