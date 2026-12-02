import { describe, expect, it, vi } from 'vitest'

import { PlanApprovedDismissals } from './planApprovedDismissals'

const STORY = { key: 'plan-1', runId: 'impl-1', on: 'run' as const }
const GROUP = { key: 'g1', runId: 'g1', on: 'group-run' as const }

function deferred() {
  let resolve!: () => void
  let reject!: (err: Error) => void
  const promise = new Promise<void>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

describe('PlanApprovedDismissals', () => {
  it('hides an approved line at once, before it is kept, and tells every listener', async () => {
    const sent = deferred()
    const send = vi.fn(() => sent.promise)
    const dismissals = new PlanApprovedDismissals(send)
    const listener = vi.fn()
    dismissals.subscribe(listener)
    expect(dismissals.isDismissed('plan-1')).toBe(false)
    const done = dismissals.dismiss(STORY)
    expect(dismissals.isDismissed('plan-1')).toBe(true)
    expect(dismissals.isDismissed('g1')).toBe(false)
    expect(listener).toHaveBeenCalledTimes(1)
    expect(send).toHaveBeenCalledWith(STORY)
    sent.resolve()
    expect(await done).toBe(true)
    expect(dismissals.isDismissed('plan-1')).toBe(true)
    expect(listener).toHaveBeenCalledTimes(1)
  })

  it('takes a second press as the same one, keeping it once', async () => {
    const send = vi.fn(async () => {})
    const dismissals = new PlanApprovedDismissals(send)
    const listener = vi.fn()
    dismissals.subscribe(listener)
    const first = dismissals.dismiss(GROUP)
    expect(await dismissals.dismiss(GROUP)).toBe(true)
    expect(await first).toBe(true)
    expect(send).toHaveBeenCalledTimes(1)
    expect(listener).toHaveBeenCalledTimes(1)
  })

  it('shows the line again when it could not be kept, and a later press tries again', async () => {
    const send = vi
      .fn()
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce(undefined)
    const dismissals = new PlanApprovedDismissals(send)
    const listener = vi.fn()
    dismissals.subscribe(listener)
    expect(await dismissals.dismiss(STORY)).toBe(false)
    expect(dismissals.isDismissed('plan-1')).toBe(false)
    expect(listener).toHaveBeenCalledTimes(2)
    expect(await dismissals.dismiss(STORY)).toBe(true)
    expect(dismissals.isDismissed('plan-1')).toBe(true)
    expect(send).toHaveBeenCalledTimes(2)
  })

  it('stops telling a listener once it unsubscribed', async () => {
    const dismissals = new PlanApprovedDismissals(async () => {})
    const listener = vi.fn()
    const off = dismissals.subscribe(listener)
    off()
    await dismissals.dismiss(STORY)
    expect(listener).not.toHaveBeenCalled()
  })
})
