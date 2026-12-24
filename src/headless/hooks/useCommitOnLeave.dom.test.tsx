import { cleanup, renderHook } from '@testing-library/react'
import type { CliPlan } from 'thefactory-tools/types'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { cliPlanView } from '../utils/cliPlan'
import { useCliPlanKeptOnLeave, useCommitOnLeave } from './useCommitOnLeave'

afterEach(cleanup)

it('saves what was typed last when the view goes, and nothing before', () => {
  const saved: string[] = []
  const view = renderHook(({ text }) => useCommitOnLeave(() => saved.push(text)), {
    initialProps: { text: '2' },
  })
  view.rerender({ text: '27' })
  expect(saved).toEqual([])
  view.unmount()
  expect(saved).toEqual(['27'])
})

describe('useCliPlanKeptOnLeave', () => {
  const context = { today: '2026-12-21', since: '2026-09-24' }
  const ultra: CliPlan = {
    presetId: 'ultra',
    billing: 'subscription',
    feeMonthlyUSD: 200,
    paidBy: 'me',
    since: '2026-09-24',
  }
  const company: CliPlan = {
    presetId: 'enterprise',
    billing: 'subscription',
    includedMonthlyUSD: 200,
    paidBy: 'company',
  }

  function left(plan: CliPlan | undefined, typed: Record<string, string> = {}) {
    const save = vi.fn()
    const view = cliPlanView({ cli: 'claude-code', plan, ...context })
    const { since, renewDay, endsOn, resumesOn, included } = view
    const texts = { since, renewDay, endsOn, resumesOn, included, ...typed }
    const hook = renderHook(() => useCliPlanKeptOnLeave({ plan, view, texts, context, save }))
    expect(save).not.toHaveBeenCalled()
    hook.unmount()
    return save.mock.calls
  }

  it('saves the one day changed', () => {
    expect(left(ultra, { renewDay: '27' })).toEqual([[{ ...ultra, renewDay: 27 }]])
  })

  it('saves every field changed in one plan, a pause after the end it needs', () => {
    expect(left(ultra, { resumesOn: '3 Feb', since: '1 Oct', endsOn: '27 Dec' })).toEqual([
      [{ ...ultra, since: '2026-10-01', endsOn: '2026-12-27', resumesOn: '2027-02-03' }],
    ])
  })

  it('saves the included spend typed, with a day beside it or alone', () => {
    expect(left(company, { included: '$350' })).toEqual([[{ ...company, includedMonthlyUSD: 350 }]])
    expect(left(company, { included: '350', renewDay: '9' })).toEqual([
      [{ ...company, includedMonthlyUSD: 350, renewDay: 9 }],
    ])
  })

  it('saves nothing for a panel left as it was, or with no plan', () => {
    expect(left(ultra)).toEqual([])
    expect(left(company)).toEqual([])
    expect(left(undefined, { renewDay: '27' })).toEqual([])
  })

  it('saves nothing for what is refused, and still saves what is not', () => {
    expect(left(ultra, { renewDay: '45' })).toEqual([])
    expect(left(company, { included: 'lots' })).toEqual([])
    expect(left(ultra, { endsOn: '1 Sep', renewDay: '5' })).toEqual([[{ ...ultra, renewDay: 5 }]])
  })
})
