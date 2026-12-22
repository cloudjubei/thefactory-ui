import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { CliPlan } from 'thefactory-tools/types'

import { cliPlanView } from '../utils/cliPlan'
import { useCliPlanFields } from './useCliPlanFields'

const today = '2026-12-21'
const ultra: CliPlan = {
  presetId: 'ultra',
  billing: 'subscription',
  feeMonthlyUSD: 200,
  paidBy: 'me',
}

function setup(plan: CliPlan) {
  const onChange = vi.fn()
  const view = cliPlanView({ cli: 'claude-code', plan, since: '2026-09-24', today })
  const hook = renderHook(() =>
    useCliPlanFields(view, plan, onChange, { today, since: '2026-09-24' }),
  )
  return { hook, onChange }
}

afterEach(cleanup)

describe('useCliPlanFields', () => {
  it('starts from the view and saves a field changed when it is left', () => {
    const { hook, onChange } = setup(ultra)
    expect(hook.result.current.since.text).toBe('24 Sep')
    expect(hook.result.current.renewDay.text).toBe('24')
    act(() => hook.result.current.renewDay.setText('27'))
    act(() => hook.result.current.renewDay.commit())
    expect(onChange).toHaveBeenCalledWith({ ...ultra, renewDay: 27 })
    expect(hook.result.current.renewDay.refused).toBe(false)
  })

  it('saves nothing for a field left unchanged', () => {
    const { hook, onChange } = setup(ultra)
    act(() => hook.result.current.since.commit())
    expect(onChange).not.toHaveBeenCalled()
  })

  it('marks a refused field and saves nothing', () => {
    const { hook, onChange } = setup(ultra)
    act(() => hook.result.current.endsOn.setText('1 Sep'))
    act(() => hook.result.current.endsOn.commit())
    expect(onChange).not.toHaveBeenCalled()
    expect(hook.result.current.endsOn.refused).toBe(true)
  })

  it('opens the end fields on Pause or end…, and keeps them open for a plan that ends', () => {
    const { hook } = setup(ultra)
    expect(hook.result.current.endOpen).toBe(false)
    act(() => hook.result.current.openEnd())
    expect(hook.result.current.endOpen).toBe(true)
    expect(setup({ ...ultra, endsOn: '2026-12-27' }).hook.result.current.endOpen).toBe(true)
  })
})
