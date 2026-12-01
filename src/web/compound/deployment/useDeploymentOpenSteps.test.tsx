// @vitest-environment jsdom

import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { useDeploymentOpenSteps } from '../../../headless/hooks/useDeploymentOpenSteps'
import type { DeploymentStepRowView } from '../../../headless/utils/deploymentTypes'

/** Mounts the headless hook. The test lives under web because headless code cannot import react-dom. */

const row = (id: string, attempt: number) => ({ id, attempt }) as DeploymentStepRowView

afterEach(cleanup)

describe('useDeploymentOpenSteps', () => {
  it('opens the step the run is at, and each next one as it comes, reading what ran', () => {
    const openStep = vi.fn()
    const run = { id: 'r', steps: [row('a', 1), row('b', 0)], currentStepId: 'a' }
    const { result, rerender } = renderHook((props) => useDeploymentOpenSteps(props, openStep), {
      initialProps: run,
    })
    expect([...result.current.open]).toEqual(['a'])
    expect(openStep).toHaveBeenCalledWith('r', 'a', 1)
    rerender({ ...run, steps: [row('a', 1), row('b', 1)], currentStepId: 'b' })
    expect([...result.current.open]).toEqual(['a', 'b'])
    expect(openStep).toHaveBeenCalledWith('r', 'b', 1)
  })

  it('opens and closes a step on a press, and reads nothing for a step that never ran', () => {
    const openStep = vi.fn()
    const { result } = renderHook(() =>
      useDeploymentOpenSteps({ id: 'r', steps: [row('a', 0)], currentStepId: undefined }, openStep),
    )
    expect(result.current.open.size).toBe(0)
    act(() => result.current.toggle('a'))
    expect(result.current.open.has('a')).toBe(true)
    expect(openStep).not.toHaveBeenCalled()
    act(() => result.current.toggle('a'))
    expect(result.current.open.has('a')).toBe(false)
  })
})
