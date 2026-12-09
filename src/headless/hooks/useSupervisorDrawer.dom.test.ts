import { act, cleanup, renderHook } from '@testing-library/react'
import type { WorkQueueScope } from 'thefactory-tools/types'
import { afterEach, describe, expect, it } from 'vitest'

import { useSupervisorDrawer } from './useSupervisorDrawer'

const P1: WorkQueueScope = { kind: 'project', projectId: 'p1' }
const P2: WorkQueueScope = { kind: 'project', projectId: 'p2' }
const G1: WorkQueueScope = { kind: 'group', groupId: 'g1' }

function mount(scope: WorkQueueScope | undefined) {
  return renderHook(({ s }) => useSupervisorDrawer(s), {
    initialProps: { s: scope as WorkQueueScope | undefined },
  })
}

afterEach(cleanup)

describe('useSupervisorDrawer', () => {
  it('starts closed, toggles open on Asks and closed again', () => {
    const { result } = mount(P1)
    expect(result.current.state).toEqual({ open: false })
    act(() => result.current.toggle())
    expect(result.current.state).toEqual({ open: true })
    act(() => result.current.toggle())
    expect(result.current.state).toEqual({ open: false })
  })

  it('opens on Queue with the entry outlined, and closes', () => {
    const { result } = mount(P1)
    act(() => result.current.openQueue('story:p1/a'))
    expect(result.current.state).toEqual({ open: true, tab: 'queue', highlightKey: 'story:p1/a' })
    act(() => result.current.close())
    expect(result.current.state).toEqual({ open: false })
  })

  it('closes the moment its scope changes, in the same render', () => {
    const { result, rerender } = mount(P1)
    act(() => result.current.openQueue('story:p1/a'))
    rerender({ s: P2 })
    expect(result.current.state).toEqual({ open: false })
    rerender({ s: G1 })
    expect(result.current.state).toEqual({ open: false })
  })

  it('stays closed when the person comes back to the scope it was opened for', () => {
    const { result, rerender } = mount(P1)
    act(() => result.current.toggle())
    rerender({ s: P2 })
    rerender({ s: P1 })
    expect(result.current.state).toEqual({ open: false })
  })

  it('closes when the scope goes away', () => {
    const { result, rerender } = mount(P1)
    act(() => result.current.toggle())
    rerender({ s: undefined })
    expect(result.current.state).toEqual({ open: false })
  })

  it('stays open across renders of an equal scope', () => {
    const { result, rerender } = mount(P1)
    act(() => result.current.toggle())
    rerender({ s: { kind: 'project', projectId: 'p1' } })
    expect(result.current.state).toEqual({ open: true })
  })

  it('opens for the scope shown after a change', () => {
    const { result, rerender } = mount(P1)
    act(() => result.current.toggle())
    rerender({ s: P2 })
    act(() => result.current.toggle())
    expect(result.current.state).toEqual({ open: true })
    rerender({ s: P1 })
    expect(result.current.state).toEqual({ open: false })
  })

  it('keeps its actions stable across renders and scopes', () => {
    const { result, rerender } = mount(P1)
    const first = result.current
    rerender({ s: P2 })
    expect(result.current.toggle).toBe(first.toggle)
    expect(result.current.openQueue).toBe(first.openQueue)
    expect(result.current.close).toBe(first.close)
  })
})
