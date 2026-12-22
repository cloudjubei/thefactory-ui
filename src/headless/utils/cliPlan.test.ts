import { describe, expect, it } from 'vitest'
import type { CliPlan } from 'thefactory-tools/types'

import {
  cliPlanFromPreset,
  cliPlanPresetOptions,
  cliPlanSinceOf,
  cliPlanUsedThisMonth,
  cliPlanView,
  cliPlanWithIncluded,
  cliPlanWithPaidBy,
  cliPlanWithField,
  cliPlanWithSince,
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

  it('reads a period ending after today as in force: a plan cancelled or paused', () => {
    const before = { ...plan, includedUsedThisMonthMicroUSD: 90 * M, activeTo: '2026-11-01' }
    const ending = {
      ...plan,
      activeFrom: '2026-11-01',
      activeTo: '2026-12-27',
      includedUsedThisMonthMicroUSD: 300 * M,
    }
    expect(cliPlanUsedThisMonth([before, ending], 'c1', '2026-12-21')).toBe(300 * M)
  })

  it('is unknown when the sign-in’s plan has ended', () => {
    expect(
      cliPlanUsedThisMonth([{ ...plan, activeTo: '2026-12-10' }], 'c1', '2026-12-21'),
    ).toBeUndefined()
  })

  it('is unknown before the view lands, or for a sign-in with no plan in it', () => {
    expect(cliPlanUsedThisMonth(undefined, 'c1')).toBeUndefined()
    expect(cliPlanUsedThisMonth([plan], 'c2')).toBeUndefined()
  })
})

describe('cliPlanFromPreset since', () => {
  const never = { calls: 120, firstDay: '2026-09-24' }

  it('starts a first plan on a sign-in that never had one on its first use, so its earlier runs are counted', () => {
    expect(cliPlanFromPreset('claude-code', 'ultra', undefined, never)).toEqual({
      ...ultra,
      since: '2026-09-24',
    })
  })

  it('sends no since for a sign-in that had a plan before, cleared since, so its history stays', () => {
    const hadPro = { calls: 40, firstDay: '2026-09-01', beforeDay: '2026-10-01' }
    expect(cliPlanFromPreset('claude-code', 'ultra', undefined, hadPro)).toEqual(ultra)
  })

  it('starts a changed plan today, leaving the day to the backend', () => {
    const was = { ...ultra, presetId: 'pro', feeMonthlyUSD: 20, since: '2026-09-24' }
    expect(cliPlanFromPreset('claude-code', 'ultra', was, never)).toEqual(ultra)
  })
})

describe('cliPlanWithSince and cliPlanSinceOf', () => {
  const period = {
    credentialId: 'c1',
    activeFrom: '2026-12-21',
  }

  it('sets the day the plan began', () => {
    expect(cliPlanWithSince(ultra, '2026-09-24')).toEqual({ ...ultra, since: '2026-09-24' })
  })

  it('reads the plan’s own since, else its open period’s first day', () => {
    expect(cliPlanSinceOf({ ...ultra, since: '2026-09-24' }, [period], 'c1')).toBe('2026-09-24')
    expect(cliPlanSinceOf(ultra, [{ ...period, activeTo: '2026-12-01' }, period], 'c1')).toBe(
      '2026-12-21',
    )
    expect(cliPlanSinceOf(ultra, [period], 'c2')).toBeUndefined()
    expect(cliPlanSinceOf(undefined, [period], 'c1')).toBeUndefined()
  })
})

describe('cliPlanView since and the offer', () => {
  const today = '2026-12-21'
  const uncovered = { calls: 1_775, firstDay: '2026-09-24', beforeDay: '2026-12-21' }

  it('words the since field, and offers to cover the earlier runs from the first use', () => {
    const view = cliPlanView({
      cli: 'claude-code',
      plan: ultra,
      since: '2026-12-21',
      today,
      uncovered,
    })
    expect(view.since).toBe('21 Dec')
    expect(view.offer).toEqual({
      text: '1,775 runs on this sign-in before 21 Dec have no plan, back to its first use on 24 Sep.',
      button: 'Count them from 24 Sep',
      coverFrom: '2026-09-24',
    })
  })

  it('counts the runs before the earliest plan, not the current one, after a plan change', () => {
    const view = cliPlanView({
      cli: 'claude-code',
      plan: ultra,
      since: '2026-12-10',
      today,
      uncovered: { calls: 300, firstDay: '2026-09-01', beforeDay: '2026-10-01' },
    })
    expect(view.since).toBe('10 Dec')
    expect(view.offer).toEqual({
      text: '300 runs on this sign-in before 1 Oct, when its first plan began, have no plan, back to its first use on 1 Sep.',
      button: 'Count them from 1 Sep',
      coverFrom: '2026-09-01',
    })
  })

  it('offers it with no plan right now, when an earlier plan left runs before it', () => {
    const view = cliPlanView({
      cli: 'claude-code',
      today,
      uncovered: { calls: 40, firstDay: '2026-09-01', beforeDay: '2026-10-01' },
    })
    expect(view.offer?.coverFrom).toBe('2026-09-01')
    expect(view.offer?.text).toBe(
      '40 runs on this sign-in before 1 Oct, when its first plan began, have no plan, back to its first use on 1 Sep.',
    )
  })

  it('keeps showing since once earlier runs are covered, and says from when they count, once', () => {
    const view = cliPlanView({
      cli: 'claude-code',
      plan: { ...ultra, since: '2026-12-21', coveredFrom: '2026-10-01' },
      since: '2026-12-21',
      today,
    })
    expect(view.since).toBe('21 Dec')
    expect(view.covered).toBe('Runs from 1 Oct, before this plan began, count under it too.')
    expect(view.note).toBe('Charged $200 on the 21st for the month ahead.')
    expect(
      cliPlanView({ cli: 'claude-code', plan: ultra, since: '2026-12-21', today }).covered,
    ).toBe('')
  })

  it('says nothing of covered runs when they start on or after since', () => {
    const view = cliPlanView({
      cli: 'claude-code',
      plan: { ...ultra, since: '2026-12-01', coveredFrom: '2026-12-01' },
      since: '2026-12-01',
      today,
    })
    expect(view.covered).toBe('')
    expect(view.note).toBe(
      'Charged $200 on the 1st for the month ahead. Runs from 1 Dec count as included.',
    )
  })

  it('says one run', () => {
    const view = cliPlanView({
      cli: 'claude-code',
      plan: ultra,
      since: '2026-12-21',
      today,
      uncovered: { ...uncovered, calls: 1 },
    })
    expect(view.offer?.text).toBe(
      '1 run on this sign-in before 21 Dec has no plan, back to its first use on 24 Sep.',
    )
  })

  it('offers nothing with no earlier runs, or on a sign-in that never had a plan', () => {
    const base = { cli: 'claude-code', plan: ultra, since: '2026-09-24', today }
    expect(cliPlanView({ ...base, uncovered: { ...uncovered, calls: 0 } }).offer).toBeUndefined()
    expect(
      cliPlanView({ ...base, uncovered: { calls: 3, firstDay: '2026-10-01' } }).offer,
    ).toBeUndefined()
    expect(cliPlanView(base).offer).toBeUndefined()
    expect(cliPlanView({ ...base, since: undefined }).since).toBe('')
  })
})

describe('cliPlanWithField', () => {
  const today = '2026-12-21'
  const ctx = { today, since: '2026-09-24' }
  const ending = { ...ultra, since: '2026-09-24', endsOn: '2026-12-27' }

  it('sets since to a past day, refusing one on or after the end', () => {
    expect(cliPlanWithField(ultra, 'since', '24 Sep', ctx)).toEqual({
      ...ultra,
      since: '2026-09-24',
    })
    expect(cliPlanWithField(ultra, 'since', '22 Dec 2026', ctx)).toBeNull()
    expect(cliPlanWithField({ ...ending, since: '2026-09-01' }, 'since', '24 Sep', ctx)).toEqual(
      ending,
    )
    expect(cliPlanWithField(ending, 'since', '2027-01-01', ctx)).toBeNull()
  })

  it('sets the renewal day from 1 to 31, and clears it on blank', () => {
    expect(cliPlanWithField(ultra, 'renewDay', ' 27 ', ctx)).toEqual({ ...ultra, renewDay: 27 })
    expect(cliPlanWithField({ ...ultra, renewDay: 27 }, 'renewDay', '', ctx)).toEqual(ultra)
    for (const text of ['0', '32', '2.5', 'x', '-1']) {
      expect(cliPlanWithField(ultra, 'renewDay', text, ctx)).toBeNull()
    }
  })

  it('ends the plan after since, in the past or ahead; blank takes the end and any pause off', () => {
    expect(cliPlanWithField(ultra, 'endsOn', '27 Dec', ctx)).toEqual({
      ...ultra,
      endsOn: '2026-12-27',
    })
    expect(cliPlanWithField(ultra, 'endsOn', '1 Oct', ctx)).toEqual({
      ...ultra,
      endsOn: '2026-10-01',
    })
    expect(cliPlanWithField(ultra, 'endsOn', '24 Sep', ctx)).toBeNull()
    expect(cliPlanWithField({ ...ending, resumesOn: '2027-01-27' }, 'endsOn', '', ctx)).toEqual({
      ...ultra,
      since: '2026-09-24',
    })
  })

  it('resumes the plan after its end; blank leaves it cancelled', () => {
    expect(cliPlanWithField(ending, 'resumesOn', '27 Jan', ctx)).toEqual({
      ...ending,
      resumesOn: '2027-01-27',
    })
    expect(cliPlanWithField(ending, 'resumesOn', '27 Dec', ctx)).toBeNull()
    expect(cliPlanWithField(ultra, 'resumesOn', '27 Jan', ctx)).toBeNull()
    expect(cliPlanWithField({ ...ending, resumesOn: '2027-01-27' }, 'resumesOn', ' ', ctx)).toEqual(
      ending,
    )
  })
})

describe('cliPlanView renewal, end and pause', () => {
  const today = '2026-12-21'
  const base = { cli: 'claude-code', today, since: '2026-09-24' }

  it('reads the renewal day as since’s day until one is set, and words the month ahead', () => {
    const view = cliPlanView({ ...base, plan: ultra })
    expect(view).toMatchObject({
      renewDay: '24',
      endsOn: '',
      resumesOn: '',
      ending: false,
      canEnd: true,
    })
    expect(view.note).toBe(
      'Charged $200 on the 24th for the month ahead. Runs from 24 Sep count as included.',
    )
    expect(cliPlanView({ ...base, plan: { ...ultra, renewDay: 27 } }).note).toBe(
      'Charged $200 on the 27th for the month ahead; the 27 Aug charge covers 24 Sep. Runs from 24 Sep count as included.',
    )
  })

  it('says since was set to the day the plan was picked while runs before this, the earliest plan, are uncovered', () => {
    const view = cliPlanView({
      ...base,
      since: '2026-12-21',
      plan: { ...ultra, renewDay: 27 },
      uncovered: { calls: 1_775, firstDay: '2026-09-24', beforeDay: '2026-12-21' },
    })
    expect(view.note).toBe('Since was set to the day the plan was picked.')
    const later = cliPlanView({
      ...base,
      since: '2026-12-10',
      plan: { ...ultra, renewDay: 10 },
      uncovered: { calls: 300, firstDay: '2026-09-01', beforeDay: '2026-10-01' },
    })
    expect(later.note).toBe(
      'Charged $200 on the 10th for the month ahead. Runs from 10 Dec count as included.',
    )
  })

  it('words a cancelled plan: its chip, its last renewal and when runs stop counting', () => {
    const view = cliPlanView({ ...base, plan: { ...ultra, renewDay: 27, endsOn: '2026-12-27' } })
    expect(view).toMatchObject({
      chip: 'Ultra (was Max 20x) · ends 27 Dec',
      endsOn: '27 Dec',
      resumesOn: '',
      ending: true,
      note: 'Last renewal 27 Nov. Runs after 27 Dec have no plan.',
    })
  })

  it('words a paused plan: its chip, the renewal skipped and the next one', () => {
    const plan = { ...ultra, renewDay: 27, endsOn: '2026-12-27', resumesOn: '2027-01-27' }
    expect(cliPlanView({ ...base, plan })).toMatchObject({
      chip: 'Ultra (was Max 20x) · paused until 27 Jan',
      resumesOn: '27 Jan',
      note: 'No renewal on 27 Dec; next one on 27 Jan.',
    })
  })

  it('holds a renewal day past a short month’s end, and names 1st, 2nd, 3rd, 21st', () => {
    const view = cliPlanView({ ...base, since: '2026-12-10', plan: { ...ultra, renewDay: 31 } })
    expect(view.note).toBe(
      'Charged $200 on the 31st for the month ahead; the 30 Nov charge covers 10 Dec. Runs from 10 Dec count as included.',
    )
    for (const [day, nth] of [
      [1, '1st'],
      [2, '2nd'],
      [3, '3rd'],
      [11, '11th'],
      [21, '21st'],
      [22, '22nd'],
      [23, '23rd'],
    ] as const) {
      expect(
        cliPlanView({ ...base, since: '2026-12-01', plan: { ...ultra, renewDay: day } }).note,
      ).toMatch(new RegExp(`on the ${nth}[ ;]`))
    }
  })

  it('says a company plan with no fee renews, and offers no renewal for one billed per token', () => {
    expect(cliPlanView({ ...base, plan: teams })).toMatchObject({
      renews: true,
      canEnd: true,
      note: 'Renews on the 24th. Runs from 24 Sep count as included.',
    })
    expect(cliPlanView({ ...base, plan: apiKey })).toMatchObject({
      note: '',
      renews: false,
      canEnd: false,
    })
  })

  it('offers no renewal, pause or end on a free plan, and only says from when runs count', () => {
    expect(cliPlanView({ ...base, plan: free })).toMatchObject({
      renews: false,
      canEnd: false,
      note: 'Runs from 24 Sep count as included.',
    })
    expect(cliPlanView({ ...base, plan: { ...free, coveredFrom: '2026-09-01' } })).toMatchObject({
      covered: 'Runs from 1 Sep, before this plan began, count under it too.',
      note: '',
    })
  })

  it('offers renewal, pause and end on a paid plan', () => {
    expect(cliPlanView({ ...base, plan: ultra })).toMatchObject({ renews: true, canEnd: true })
  })
})
