import { describe, expect, it, vi } from 'vitest'

import { PlanApprovedDismissals } from './planApprovedDismissals'

describe('PlanApprovedDismissals', () => {
  it('hides an approved line at once and tells every listener', () => {
    const dismissals = new PlanApprovedDismissals()
    const listener = vi.fn()
    dismissals.subscribe(listener)
    expect(dismissals.isDismissed('plan-1')).toBe(false)
    dismissals.dismiss('plan-1')
    expect(dismissals.isDismissed('plan-1')).toBe(true)
    expect(dismissals.isDismissed('plan-2')).toBe(false)
    expect(listener).toHaveBeenCalledTimes(1)
  })

  it('takes a second press as the same one', () => {
    const dismissals = new PlanApprovedDismissals()
    const listener = vi.fn()
    dismissals.subscribe(listener)
    dismissals.dismiss('plan-1')
    dismissals.dismiss('plan-1')
    expect(listener).toHaveBeenCalledTimes(1)
  })

  it('stops telling a listener once it unsubscribed', () => {
    const dismissals = new PlanApprovedDismissals()
    const listener = vi.fn()
    const off = dismissals.subscribe(listener)
    off()
    dismissals.dismiss('plan-1')
    expect(listener).not.toHaveBeenCalled()
  })
})
