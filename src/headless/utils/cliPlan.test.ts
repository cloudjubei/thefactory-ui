import { describe, expect, it } from 'vitest'
import type { CliPlan } from 'thefactory-tools/types'

import {
  cliPlanFromPreset,
  cliPlanPresetOptions,
  cliPlanUsedThisMonth,
  cliPlanView,
  cliPlanWithIncluded,
  cliPlanWithPaidBy,
} from './cliPlan'

const M = 1_000_000

const ultra: CliPlan = {
  presetId: 'ultra',
  billing: 'subscription',
  feeMonthlyUSD: 200,
  paidBy: 'me',
}
const free: CliPlan = { presetId: 'free', billing: 'subscription', feeMonthlyUSD: 0, paidBy: 'me' }
const apiKey: CliPlan = { presetId: 'api-key', billing: 'metered', paidBy: 'me' }
const teams: CliPlan = {
  presetId: 'teams',
  billing: 'subscription',
  includedMonthlyUSD: 200,
  paidBy: 'company',
}

describe('cliPlanPresetOptions', () => {
  it('offers no plan first, then each preset worded with its fee', () => {
    const options = cliPlanPresetOptions('claude-code')
    expect(options[0]).toEqual({ value: '', label: 'Not set' })
    expect(options[1]).toEqual({ value: 'pro', label: 'Pro · $20 a month' })
    expect(options.find((o) => o.value === 'enterprise-seat')?.label).toBe('Enterprise seat')
    expect(options.at(-1)).toEqual({ value: 'api-key', label: 'API key (per token)' })
  })

  it('words a free preset without a fee, and offers only no plan for an unknown CLI', () => {
    expect(cliPlanPresetOptions('codex')[1]).toEqual({ value: 'free', label: 'Free' })
    expect(cliPlanPresetOptions('nope')).toEqual([{ value: '', label: 'Not set' }])
  })
})

describe('cliPlanFromPreset', () => {
  it('takes billing and fee from the preset, paid by the person', () => {
    expect(cliPlanFromPreset('claude-code', 'ultra')).toEqual(ultra)
    expect(cliPlanFromPreset('claude-code', 'api-key')).toEqual(apiKey)
  })

  it('clears the plan for no preset or one the CLI does not have', () => {
    expect(cliPlanFromPreset('claude-code', '')).toBeUndefined()
    expect(cliPlanFromPreset('claude-code', 'teams')).toBeUndefined()
  })

  it('starts a seat that may be a company’s as paid by the company, keeping a choice already made', () => {
    expect(cliPlanFromPreset('claude-code', 'team-premium')?.paidBy).toBe('company')
    expect(
      cliPlanFromPreset('claude-code', 'team-premium', { ...ultra, paidBy: 'me' })?.paidBy,
    ).toBe('me')
  })

  it('keeps an included spend already given when the preset asks for one', () => {
    expect(cliPlanFromPreset('cursor-agent', 'teams', teams)).toEqual(teams)
    expect(cliPlanFromPreset('cursor-agent', 'teams')).toEqual({
      presetId: 'teams',
      billing: 'subscription',
      paidBy: 'company',
    })
    expect(cliPlanFromPreset('cursor-agent', 'pro', teams)?.includedMonthlyUSD).toBeUndefined()
  })
})

describe('cliPlanWithIncluded and cliPlanWithPaidBy', () => {
  it('reads dollars typed with or without a sign or commas, and clears on blank', () => {
    expect(cliPlanWithIncluded(teams, '$1,250')?.includedMonthlyUSD).toBe(1_250)
    expect(cliPlanWithIncluded(teams, ' 80.5 ')?.includedMonthlyUSD).toBe(80.5)
    expect(cliPlanWithIncluded(teams, '')).not.toHaveProperty('includedMonthlyUSD')
  })

  it('reads thousands groups, a single decimal point and a leading sign', () => {
    expect(cliPlanWithIncluded(teams, '1,000,000')?.includedMonthlyUSD).toBe(1_000_000)
    expect(cliPlanWithIncluded(teams, '$ 12')?.includedMonthlyUSD).toBe(12)
    expect(cliPlanWithIncluded(teams, '0.75')?.includedMonthlyUSD).toBe(0.75)
  })

  it.each([
    ['words', 'lots'],
    ['a negative amount', '-5'],
    ['doubled commas', '1,,0'],
    ['a comma not grouping thousands', '1,25'],
    ['a short group after the first', '1,000,00'],
    ['a leading comma', ',100'],
    ['a trailing comma', '100,'],
    ['two decimal points', '1.2.3'],
    ['a bare point', '.'],
    ['a trailing point', '5.'],
    ['a sign after the amount', '200$'],
    ['two signs', '$$200'],
    ['a comma after the point', '1.000,5'],
  ])('refuses %s', (_, text) => {
    expect(cliPlanWithIncluded(teams, text)).toBeNull()
  })

  it('sets who pays', () => {
    expect(cliPlanWithPaidBy(teams, 'me').paidBy).toBe('me')
  })
})

describe('cliPlanView chip and use', () => {
  it('reads no plan set, with nothing used and nothing to pull', () => {
    const view = cliPlanView({ cli: 'claude-code' })
    expect(view).toMatchObject({
      chip: 'No plan set',
      used: '',
      presetId: '',
      askIncluded: false,
      askPaidBy: false,
      provider: {
        name: 'Anthropic',
        state: 'nothing-to-pull',
        text: 'Nothing to pull: no plan set.',
        canPull: false,
      },
    })
  })

  it('words a paid plan with its month’s list value', () => {
    const view = cliPlanView({ cli: 'claude-code', plan: ultra, usedThisMonthMicroUSD: 1_480 * M })
    expect(view.chip).toBe('Ultra (was Max 20x) · $200 a month')
    expect(view.used).toBe('This month ≈ $1,480 at list price')
    expect(view.provider).toMatchObject({ state: 'not-offered', canPull: false })
  })

  it('words a free plan, with nothing to pull on it', () => {
    const view = cliPlanView({ cli: 'codex', plan: free, usedThisMonthMicroUSD: 210 * M })
    expect(view.chip).toBe('Free · $0')
    expect(view.provider).toMatchObject({
      name: 'OpenAI',
      state: 'nothing-to-pull',
      text: 'Nothing to pull on Free.',
    })
  })

  it('words an API key as per token, with no month’s plan use', () => {
    const view = cliPlanView({ cli: 'codex', plan: apiKey, usedThisMonthMicroUSD: 5 * M })
    expect(view.chip).toBe('API key · per token')
    expect(view.used).toBe('')
    expect(view.provider.text).toBe('Nothing to pull: billed per token, counted from each call.')
  })

  it('words a company plan by its included spend, asks for it and who pays, and pulls once read', () => {
    const view = cliPlanView({
      cli: 'cursor-agent',
      plan: teams,
      usedThisMonthMicroUSD: 143 * M,
      pulled: true,
    })
    expect(view).toMatchObject({
      chip: 'Teams · $200 included',
      used: '$143 of $200 included used',
      presetId: 'teams',
      askIncluded: true,
      askPaidBy: true,
      included: '$200',
      paidBy: 'company',
      provider: { name: 'Cursor', state: 'pulled', canPull: true },
    })
  })

  it('reads a company plan not offered until its usage was read', () => {
    expect(cliPlanView({ cli: 'cursor-agent', plan: teams }).provider.state).toBe('not-offered')
  })

  it('leaves the use empty when it is not known yet', () => {
    expect(cliPlanView({ cli: 'claude-code', plan: ultra }).used).toBe('')
  })
})

describe('cliPlanUsedThisMonth', () => {
  const plan = {
    credentialId: 'c1',
    label: 'Personal',
    billing: 'subscription' as const,
    paidBy: 'me' as const,
    activeFrom: '2026-10-01',
    includedUsedThisMonthMicroUSD: 1_480 * M,
    source: 'set-by-you' as const,
  }

  it('reads the month’s use of the sign-in’s plan', () => {
    expect(cliPlanUsedThisMonth([plan], 'c1')).toBe(1_480 * M)
  })

  it('reads the open period when the plan changed within the range', () => {
    const ended = { ...plan, includedUsedThisMonthMicroUSD: 90 * M, activeTo: '2026-12-10' }
    const open = { ...plan, activeFrom: '2026-12-10', includedUsedThisMonthMicroUSD: 300 * M }
    expect(cliPlanUsedThisMonth([ended, open], 'c1')).toBe(300 * M)
    expect(cliPlanUsedThisMonth([open, ended], 'c1')).toBe(300 * M)
  })

  it('is unknown when the sign-in’s plan has ended', () => {
    expect(cliPlanUsedThisMonth([{ ...plan, activeTo: '2026-12-10' }], 'c1')).toBeUndefined()
  })

  it('is unknown before the view lands, or for a sign-in with no plan in it', () => {
    expect(cliPlanUsedThisMonth(undefined, 'c1')).toBeUndefined()
    expect(cliPlanUsedThisMonth([plan], 'c2')).toBeUndefined()
  })
})
