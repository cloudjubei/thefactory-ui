// @vitest-environment jsdom

import { act, cleanup, renderHook } from '@testing-library/react'
import type { DeploymentStep } from 'thefactory-tools/types'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { useDeploymentRecipeDraft } from '../../../headless/hooks/useDeploymentRecipeDraft'

/** Mounts the headless hook. The test lives under web because headless code cannot import react-dom. */

const SAVED: DeploymentStep[] = [
  { id: 'checkout-dev', kind: 'checkout', branch: 'dev' },
  { id: 'push-dev', kind: 'push', branch: 'dev' },
]

function mount(over: Partial<Parameters<typeof useDeploymentRecipeDraft>[0]> = {}) {
  const input = {
    saved: SAVED,
    serverProblems: [] as string[],
    saving: false,
    saveRecipe: vi.fn(async () => true),
    clearServerProblems: vi.fn(),
    ...over,
  }
  return {
    input,
    ...renderHook((props) => useDeploymentRecipeDraft(props), { initialProps: input }),
  }
}

afterEach(cleanup)

describe('useDeploymentRecipeDraft', () => {
  it('opens on the saved steps, or one new step when none are saved', () => {
    const { result, input } = mount()
    expect(result.current.editing).toBe(false)
    act(() => result.current.begin())
    expect(result.current.steps.map((s) => s.id)).toEqual(['checkout-dev', 'push-dev'])
    expect(input.clearServerProblems).toHaveBeenCalled()
    const empty = mount({ saved: [] })
    act(() => empty.result.current.begin())
    expect(empty.result.current.steps.map((s) => s.kind)).toEqual(['command'])
  })

  it('changes steps field by field, kind by kind, and moves, adds and removes them', () => {
    const { result } = mount()
    act(() => result.current.begin())
    act(() => result.current.setField(1, 'label', 'Push it'))
    act(() => result.current.setFlag(1, 'confirm', true))
    act(() => result.current.setKind(0, 'command'))
    act(() => result.current.move(1, -1))
    act(() => result.current.add())
    act(() => result.current.remove(2))
    expect(result.current.steps.map((s) => [s.id, s.kind, s.label, s.confirm])).toEqual([
      ['push-dev', 'push', 'Push it', true],
      ['checkout-dev', 'command', '', false],
    ])
  })

  it('checks the steps as the backend does before saving, and saves only when nothing is wrong', async () => {
    const { result, input } = mount()
    act(() => result.current.begin())
    act(() => result.current.move(1, -1))
    await act(() => result.current.save())
    expect(input.saveRecipe).not.toHaveBeenCalled()
    expect(result.current.steps[0]!.problems).toEqual([
      'Step "push-dev": needs a checkout step before it.',
    ])
    act(() => result.current.move(1, -1))
    await act(() => result.current.save())
    expect(input.saveRecipe).toHaveBeenCalledWith(SAVED)
    expect(result.current.editing).toBe(false)
  })

  it('stays open when the save is refused, the backend’s problems on their step', async () => {
    const { result, input, rerender } = mount({ saveRecipe: vi.fn(async () => false) })
    act(() => result.current.begin())
    await act(() => result.current.save())
    expect(result.current.editing).toBe(true)
    rerender({
      ...input,
      serverProblems: ['Step "push-dev": a push step needs "branch".', 'Whole recipe.'],
    })
    expect(result.current.steps[1]!.problems).toEqual([
      'Step "push-dev": a push step needs "branch".',
    ])
    expect(result.current.recipeProblems).toEqual(['Whole recipe.'])
    act(() => result.current.cancel())
    expect(result.current.editing).toBe(false)
  })
})
