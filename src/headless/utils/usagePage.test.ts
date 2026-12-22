import { describe, expect, it } from 'vitest'
import type { UsageScopeView, UsageViewPlan, UsageViewRow } from 'thefactory-tools/types'

import {
  usageBreakdownOptions,
  usageDay,
  usageEffectiveBreakdown,
  usageEffectiveScope,
  usageMoney,
  usagePageView,
  usageRangeLabel,
  usageScopeOptions,
  usageScopeParam,
} from './usagePage'

const M = 1_000_000

const row = (
  key: string,
  billedUSD: number,
  includedUSD: number,
  calls: number,
  over: Partial<UsageViewRow> = {},
): UsageViewRow => ({
  key,
  billedPerTokenMicroUSD: billedUSD * M,
  includedListValueMicroUSD: includedUSD * M,
  calls,
  unpricedCalls: 0,
  ...over,
})

const reasons = (over: Partial<UsageScopeView['totals']['unpriced']['byReason']> = {}) => ({
  'no-plan-set': 0,
  'no-price': 0,
  'tokens-incomplete': 0,
  'sign-in-unreadable': 0,
  ...over,
})

const plan = (over: Partial<UsageViewPlan> = {}): UsageViewPlan => ({
  credentialId: 'c1',
  cli: 'claude-code',
  label: 'Personal',
  presetId: 'ultra',
  billing: 'subscription',
  feeMonthlyUSD: 200,
  paidBy: 'me',
  activeFrom: '2026-10-01',
  includedUsedThisMonthMicroUSD: 1_480 * M,
  source: 'set-by-you',
  ...over,
})

function view(over: Partial<UsageScopeView> = {}): UsageScopeView {
  return {
    scope: { kind: 'all' },
    range: '30d',
    fromDay: '2026-11-22',
    toDay: '2026-12-21',
    bucket: 'week',
    totals: {
      spentMicroUSD: 612 * M,
      billedPerTokenMicroUSD: 412 * M,
      planFeesMicroUSD: 200 * M,
      planFeesApportioned: false,
      includedListValueMicroUSD: 1_480 * M,
      overageListValueMicroUSD: 0,
      calls: 18_200,
      unpriced: { calls: 0, byReason: reasons() },
    },
    plans: [plan()],
    byKind: [row('chat', 96, 610, 9_800), row('agent-run', 316, 870, 8_400)],
    byProject: [row('p1', 300, 1_000, 12_000), row('none', 112, 480, 6_200)],
    byModel: [
      row('cli:claude-code:anthropic:claude-opus-5-5', 0, 1_480, 9_000),
      row('api::openai:gpt-5-mini', 412, 0, 9_200),
    ],
    overTime: [
      row('2026-11-16', 100, 300, 4_000),
      row('2026-11-23', 100, 300, 4_000),
      row('2026-11-30', 100, 300, 4_000),
      row('2026-12-07', 100, 300, 4_000),
      row('2026-12-14', 12, 280, 2_200),
    ],
    ...over,
  }
}

describe('usageMoney', () => {
  it('words zero, cents under a dollar, and whole dollars with commas from one up', () => {
    expect(usageMoney(0)).toBe('$0')
    expect(usageMoney(410_000)).toBe('$0.41')
    expect(usageMoney(3_412_500)).toBe('$3')
    expect(usageMoney(412 * M)).toBe('$412')
    expect(usageMoney(1_480_400_000)).toBe('$1,480')
  })

  it('keeps a tiny charge visible rather than rounding it to nothing', () => {
    expect(usageMoney(3_000)).toBe('<$0.01')
  })
})

describe('usageRangeLabel', () => {
  it('names each range', () => {
    expect(usageRangeLabel('1d')).toBe('1 day')
    expect(usageRangeLabel('7d')).toBe('7 days')
    expect(usageRangeLabel('all')).toBe('All time')
  })
})

describe('usageScopeOptions', () => {
  it('names the active project and group', () => {
    const options = usageScopeOptions({
      project: { id: 'p1', title: 'thefactory-tools' },
      group: { id: 'g1', title: 'TheFactory' },
    })
    expect(options).toEqual([
      { value: 'all', label: 'All projects' },
      { value: 'project', label: 'Project: thefactory-tools' },
      { value: 'group', label: 'Group: TheFactory' },
    ])
  })

  it('disables a choice with nothing active', () => {
    const options = usageScopeOptions({ group: { id: 'g1', title: 'TheFactory' } })
    expect(options[1]).toEqual({ value: 'project', label: 'Project', disabled: true })
    expect(options[2]?.disabled).toBeUndefined()
  })
})

describe('usageEffectiveScope and usageScopeParam', () => {
  const targets = { project: { id: 'p1', title: 'Tools' }, group: { id: 'g 1', title: 'G' } }

  it('reads a project or group choice as its query', () => {
    expect(usageScopeParam('all', targets)).toBe('all')
    expect(usageScopeParam('project', targets)).toBe('project:p1')
    expect(usageScopeParam('group', targets)).toBe('group:g 1')
  })

  it('falls back to all when the chosen project or group is no longer active', () => {
    expect(usageEffectiveScope('project', {})).toBe('all')
    expect(usageEffectiveScope('group', { project: targets.project })).toBe('all')
    expect(usageScopeParam('group', { project: targets.project })).toBe('all')
    expect(usageEffectiveScope('project', targets)).toBe('project')
  })
})

describe('usageBreakdownOptions and usageEffectiveBreakdown', () => {
  it('offers every split in the all scope', () => {
    expect(usageBreakdownOptions('all').map((o) => o.label)).toEqual([
      'What it was',
      'Project',
      'Model & CLI',
      'Over time',
    ])
  })

  it('calls the project split "Project in group" in a group scope', () => {
    expect(usageBreakdownOptions('group')[1]?.label).toBe('Project in group')
  })

  it('hides the project split in a project scope, and falls back from it', () => {
    expect(usageBreakdownOptions('project').map((o) => o.value)).toEqual(['kind', 'model', 'time'])
    expect(usageEffectiveBreakdown('project', 'project')).toBe('kind')
    expect(usageEffectiveBreakdown('project', 'group')).toBe('project')
    expect(usageEffectiveBreakdown('time', 'project')).toBe('time')
  })
})

describe('usagePageView tiles', () => {
  it('words the five tiles of a whole view', () => {
    const page = usagePageView(view(), 'kind', {})
    expect(page.tiles.map((t) => [t.label, t.value, t.sub])).toEqual([
      ['Spent', '$612', 'billed per token + plans'],
      ['Billed per token', '$412', 'API keys, metered'],
      ['Plans', '$200', 'Claude Code · Ultra (was Max 20x) · $200 a month'],
      ['Included in plans', '≈ $1,480', 'plan usage at API list price'],
      ['Calls', '18,200', 'every call, priced or not'],
    ])
    expect(page.empty).toBe(false)
  })

  it('marks spent and plans ≈ when plan fees were shared out by use', () => {
    const totals = {
      ...view().totals,
      planFeesApportioned: true,
      planFeesMicroUSD: 68 * M,
      spentMicroUSD: 480 * M,
    }
    const page = usagePageView(
      view({ scope: { kind: 'project', projectId: 'p1' }, totals }),
      'kind',
      {},
    )
    expect(page.tiles[0]?.value).toBe('≈ $480')
    expect(page.tiles[2]).toMatchObject({ value: '≈ $68', sub: 'share of plan fees, by use' })
  })

  it('counts several paid plans, and leaves out plans a company pays', () => {
    const plans = [
      plan(),
      plan({ credentialId: 'c2', cli: 'codex', presetId: 'plus', feeMonthlyUSD: 20 }),
      plan({ credentialId: 'c3', cli: 'cursor-agent', paidBy: 'company' }),
    ]
    expect(usagePageView(view({ plans }), 'kind', {}).tiles[2]?.sub).toBe('2 plans you pay for')
    expect(usagePageView(view({ plans: [plans[2]!] }), 'kind', {}).tiles[2]?.sub).toBe(
      'no plan you pay for',
    )
  })

  it('says no plan renewed in the last 24 hours when 1 day charged none', () => {
    const totals = { ...view().totals, planFeesMicroUSD: 0 }
    const tile = usagePageView(view({ range: '1d', bucket: 'hour', totals }), 'kind', {}).tiles[2]
    expect(tile).toMatchObject({ value: '$0', sub: 'no renewal in the last 24 hours' })
  })

  it('names overage past what plans include under the included tile', () => {
    const totals = { ...view().totals, overageListValueMicroUSD: 37 * M }
    expect(usagePageView(view({ totals }), 'kind', {}).tiles[3]?.sub).toBe(
      '≈ $37 past what plans include',
    )
  })
})

describe('usagePageView plans', () => {
  it('words a plan set by the person, a free plan, and a company plan pulled from its provider', () => {
    const plans = [
      plan(),
      plan({
        credentialId: 'c2',
        cli: 'codex',
        presetId: 'free',
        feeMonthlyUSD: 0,
        includedUsedThisMonthMicroUSD: 0,
      }),
      plan({
        credentialId: 'c3',
        cli: 'cursor-agent',
        presetId: 'teams',
        feeMonthlyUSD: undefined,
        includedMonthlyUSD: 200,
        includedUsedThisMonthMicroUSD: 143 * M,
        paidBy: 'company',
        source: 'from-provider',
      }),
    ]
    expect(usagePageView(view({ plans }), 'kind', {}).plans).toEqual([
      {
        key: 'c1:2026-10-01',
        text: 'Claude Code · Ultra (was Max 20x) · $200 a month · set by you',
        tone: 'set-by-you',
      },
      { key: 'c2:2026-10-01', text: 'Codex · Free · $0 · set by you', tone: 'set-by-you' },
      {
        key: 'c3:2026-10-01',
        text: 'Cursor · Teams · $143 of $200 included used · from Cursor',
        tone: 'from-provider',
      },
    ])
  })

  it('keeps a plan replaced within the range as its own chip, saying until when', () => {
    const plans = [
      plan({ presetId: 'pro', feeMonthlyUSD: 20, activeTo: '2026-12-10' }),
      plan({ activeFrom: '2026-12-10' }),
    ]
    const chips = usagePageView(view({ plans }), 'kind', {}).plans
    expect(chips.map((c) => c.key)).toEqual(['c1:2026-10-01', 'c1:2026-12-10'])
    expect(chips.map((c) => c.text)).toEqual([
      'Claude Code · Pro · $20 a month · set by you · until 10 Dec',
      'Claude Code · Ultra (was Max 20x) · $200 a month · set by you',
    ])
  })

  it('says when a cancelled plan ends, and until when a paused one is paused', () => {
    const plans = [
      plan({ activeTo: '2026-12-27', endsOn: '2026-12-27', renewDay: 27 }),
      plan({
        credentialId: 'c2',
        activeTo: '2026-12-27',
        endsOn: '2026-12-27',
        resumesOn: '2027-01-27',
      }),
    ]
    expect(usagePageView(view({ plans }), 'kind', {}).plans.map((c) => c.text)).toEqual([
      'Claude Code · Ultra (was Max 20x) · $200 on the 27th · set by you · ends 27 Dec',
      'Claude Code · Ultra (was Max 20x) · $200 a month · set by you · paused until 27 Jan',
    ])
  })

  it('names an LLM config plan by its label, and a plan set by hand by its billing', () => {
    const p = plan({
      cli: undefined,
      label: 'Work key',
      presetId: undefined,
      billing: 'metered',
      feeMonthlyUSD: undefined,
    })
    expect(usagePageView(view({ plans: [p] }), 'kind', {}).plans[0]?.text).toBe(
      'Work key · Per token · set by you',
    )
  })
})

describe('usagePageView unpriced', () => {
  it('reads none when every call has a price', () => {
    expect(usagePageView(view(), 'kind', {}).unpriced).toEqual({
      calls: 0,
      count: 'none',
      reasons: [],
    })
  })

  it('lists the reasons with calls, most first, in plain words', () => {
    const totals = {
      ...view().totals,
      unpriced: {
        calls: 14,
        byReason: reasons({ 'no-price': 1, 'no-plan-set': 9, 'sign-in-unreadable': 4 }),
      },
    }
    expect(usagePageView(view({ totals }), 'kind', {}).unpriced).toEqual({
      calls: 14,
      count: '14 calls',
      reasons: [
        { reason: 'no-plan-set', text: '9 × on a sign-in with no plan set' },
        { reason: 'sign-in-unreadable', text: '4 × sign-in unreadable, plan not known' },
        { reason: 'no-price', text: '1 × model missing from the price table' },
      ],
    })
  })

  it('says one call', () => {
    const totals = {
      ...view().totals,
      unpriced: { calls: 1, byReason: reasons({ 'tokens-incomplete': 1 }) },
    }
    expect(usagePageView(view({ totals }), 'kind', {}).unpriced.count).toBe('1 call')
  })
})

describe('usagePageView table', () => {
  it('names kinds, and words each cell', () => {
    const table = usagePageView(view(), 'kind', {}).table
    expect(table.firstColumn).toBe('What it was')
    expect(table.rows.map((r) => [r.name, r.billed, r.included, r.calls])).toEqual([
      ['Chats', '$96', '≈ $610', '9,800'],
      ['Agent runs', '$316', '≈ $870', '8,400'],
    ])
  })

  it('shares the bar by money, and by calls when no row has any', () => {
    const rows = usagePageView(view(), 'kind', {}).table.rows
    expect(rows.map((r) => r.share)).toEqual([37, 63])
    const free = view({ byKind: [row('chat', 0, 0, 1), row('eval', 0, 0, 3)] })
    expect(usagePageView(free, 'kind', {}).table.rows.map((r) => r.share)).toEqual([25, 75])
  })

  it('titles the bar column Share for a split of the whole', () => {
    expect(usagePageView(view(), 'kind', {}).table.shareColumn).toBe('Share')
    expect(usagePageView(view(), 'project', {}).table.shareColumn).toBe('Share')
    expect(usagePageView(view(), 'model', {}).table.shareColumn).toBe('Share')
  })

  it('scales the bar over time to the busiest bucket, and titles it so', () => {
    const table = usagePageView(view(), 'time', {}).table
    expect(table.shareColumn).toBe('vs busiest')
    expect(table.rows.map((r) => r.share)).toEqual([100, 100, 100, 100, 73])
    const quiet = view({
      overTime: [
        row('2026-12-20', 0, 0, 0),
        row('2026-12-21', 0, 0, 4),
        row('2026-12-22', 0, 0, 1),
      ],
    })
    expect(usagePageView(quiet, 'time', {}).table.rows.map((r) => r.share)).toEqual([0, 100, 25])
  })

  it('keeps a small but real share visible', () => {
    const rows = usagePageView(
      view({ byKind: [row('chat', 1_000, 0, 1), row('trainer', 0.01, 0, 1)] }),
      'kind',
      {},
    ).table.rows
    expect(rows[1]?.share).toBe(1)
  })

  it('reads a dash for a row with nothing included', () => {
    expect(
      usagePageView(view({ byKind: [row('eval', 5, 0, 3)] }), 'kind', {}).table.rows[0]?.included,
    ).toBe('—')
  })

  it('names projects by title, Overseer itself, and a group itself', () => {
    const v = view({
      scope: { kind: 'group', groupId: 'g1', projectIds: ['p1'] },
      byProject: [
        row('p1', 1, 0, 1),
        row('group', 1, 0, 1),
        row('none', 1, 0, 1),
        row('p9', 1, 0, 1),
      ],
    })
    const table = usagePageView(v, 'project', { p1: 'thefactory-tools' }).table
    expect(table.firstColumn).toBe('Project in group')
    expect(table.rows.map((r) => r.name)).toEqual([
      'thefactory-tools',
      'Group itself (group chats, group runs)',
      'Overseer itself (no project)',
      'p9',
    ])
    expect(usagePageView(view(), 'project', {}).table.firstColumn).toBe('Project')
  })

  it('names a model by its CLI, or as API', () => {
    const v = view({
      byModel: [
        row('cli:claude-code:anthropic:claude-opus-5-5', 0, 1, 1),
        row('api::openai:gpt-5-mini', 1, 0, 1),
        row('cli:somecli:acme:m1', 1, 0, 1),
      ],
    })
    const table = usagePageView(v, 'model', {}).table
    expect(table.firstColumn).toBe('Model & CLI')
    expect(table.rows.map((r) => r.name)).toEqual([
      'Claude Code · claude-opus-5-5',
      'API · gpt-5-mini',
      'somecli · m1',
    ])
  })

  it('names buckets back from the last, oldest first', () => {
    const table = usagePageView(view(), 'time', {}).table
    expect(table.firstColumn).toBe('Week')
    expect(table.rows.map((r) => r.name)).toEqual([
      '4 weeks ago',
      '3 weeks ago',
      '2 weeks ago',
      '1 week ago',
      'This week',
    ])
    const days = view({
      bucket: 'day',
      overTime: [row('2026-12-20', 1, 0, 1), row('2026-12-21', 1, 0, 1)],
    })
    expect(usagePageView(days, 'time', {}).table).toMatchObject({
      firstColumn: 'Day',
      rows: [{ name: '1 day ago' }, { name: 'Today' }],
    })
    const hours = view({
      range: '1d',
      bucket: 'hour',
      overTime: [
        row('2026-12-21T12:00:00.000Z', 1, 0, 1),
        row('2026-12-21T13:00:00.000Z', 1, 0, 1),
        row('2026-12-21T14:00:00.000Z', 1, 0, 1),
      ],
    })
    expect(usagePageView(hours, 'time', {}).table).toMatchObject({
      firstColumn: 'Hour',
      rows: [{ name: '2 hours ago' }, { name: '1 hour ago' }, { name: 'This hour' }],
    })
    const months = view({ bucket: 'month', overTime: [row('2026-12-01', 1, 0, 1)] })
    expect(usagePageView(months, 'time', {}).table.rows[0]?.name).toBe('This month')
  })

  it('adds what a provider billed past Overseer’s own calls as its own row, with no calls', () => {
    const byKind = [row('chat', 96, 0, 9_800), row('not-through-overseer:anthropic', 230, 0, 0)]
    expect(usagePageView(view({ byKind }), 'kind', {}).table.rows.at(-1)).toMatchObject({
      name: 'Not made through Overseer (from Anthropic)',
      billed: '$230',
      included: '—',
      calls: '—',
      outside: true,
    })
  })

  it('reads the kind split when the project split is asked for in a project scope', () => {
    const v = view({ scope: { kind: 'project', projectId: 'p1' } })
    expect(usagePageView(v, 'project', {}).table.by).toBe('kind')
  })

  it('leaves out rows with no calls, and is empty when the range has none', () => {
    const totals = { ...view().totals, calls: 0 }
    const v = view({ totals, byKind: [], overTime: [row('2026-12-14', 0, 0, 0)] })
    expect(usagePageView(v, 'kind', {})).toMatchObject({ empty: true, table: { rows: [] } })
    expect(usagePageView(v, 'time', {}).table.rows).toEqual([])
  })
})

describe('usageDay', () => {
  it('names a day by its date and short month, with the year when it is not today’s', () => {
    expect(usageDay('2026-09-04')).toBe('4 Sep')
    expect(usageDay('2026-09-04', '2026-12-21')).toBe('4 Sep')
    expect(usageDay('2025-09-04', '2026-12-21')).toBe('4 Sep 2025')
  })
})
