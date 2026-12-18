import { act, renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { useGroupReviewHandoffConfirmation } from './useGroupReviewHandoffConfirmation'
import type { GroupReviewHandoffView } from '../utils/groupSignOffTypes'

const manual: GroupReviewHandoffView = {
  action: 'confirm-manual',
  ownPost: true,
  delivery: 'manual-only',
  text: 'Please review the PRs',
  destination: { label: '#engineering', url: 'https://app.slack.com/archives/C1' },
  problems: [],
}

function opened(view: GroupReviewHandoffView = manual) {
  const hook = renderHook(({ view }) => useGroupReviewHandoffConfirmation(view), {
    initialProps: { view },
  })
  act(() => hook.result.current.open())
  return hook
}

describe('useGroupReviewHandoffConfirmation', () => {
  it('keeps an opened confirmation while the same preview and destination are shown', () => {
    const hook = opened()
    expect(hook.result.current.isCurrent).toBe(true)
    hook.rerender({ view: { ...manual, destination: { ...manual.destination! } } })
    expect(hook.result.current.isCurrent).toBe(true)
  })

  it.each([
    { change: 'text', next: { ...manual, text: 'Other' } },
    { change: 'destination', next: { ...manual, destination: { label: '#x', url: 'https://x' } } },
    { change: 'refresh', next: { ...manual, previewRefreshing: true as const } },
    { change: 'action', next: { ...manual, action: undefined } },
    { change: 'own post', next: { ...manual, ownPost: undefined } },
  ])('discards the confirmation for good after a $change change', ({ next }) => {
    const hook = opened()
    hook.rerender({ view: next })
    expect(hook.result.current.isCurrent).toBe(false)
    hook.rerender({ view: manual })
    expect(hook.result.current.isCurrent).toBe(false)
  })

  it('does not open without an action to confirm', () => {
    const hook = opened({ ...manual, action: undefined })
    expect(hook.result.current.isCurrent).toBe(false)
    hook.rerender({ view: manual })
    expect(hook.result.current.isCurrent).toBe(false)
  })
})
