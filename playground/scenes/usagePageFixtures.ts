import type {
  UsageRange,
  UsageScopeView,
  UsageUnpricedReason,
  UsageViewPlan,
  UsageViewRow,
} from 'thefactory-tools/types'

import type {
  UsageBreakdownBy,
  UsageScopeChoice,
  UsageScopeTargets,
} from '../../src/headless/utils/usagePageTypes'

const M = 1_000_000

const row = (key: string, billedUSD: number, includedUSD: number, calls: number): UsageViewRow => ({
  key,
  billedPerTokenMicroUSD: Math.round(billedUSD * M),
  includedListValueMicroUSD: Math.round(includedUSD * M),
  calls,
  unpricedCalls: 0,
})

const scaled = (rows: readonly UsageViewRow[], f: number): UsageViewRow[] =>
  rows
    .map((r) => ({
      ...r,
      billedPerTokenMicroUSD: Math.round(r.billedPerTokenMicroUSD * f),
      includedListValueMicroUSD: Math.round(r.includedListValueMicroUSD * f),
      calls: Math.round(r.calls * f),
    }))
    .filter((r) => r.calls > 0)

const reasons = (over: Partial<Record<UsageUnpricedReason, number>> = {}) => ({
  'no-plan-set': 0,
  'no-price': 0,
  'tokens-incomplete': 0,
  'sign-in-unreadable': 0,
  ...over,
})

const PLANS: UsageViewPlan[] = [
  {
    credentialId: 'cred-claude',
    cli: 'claude-code',
    label: 'Personal',
    presetId: 'ultra',
    billing: 'subscription',
    feeMonthlyUSD: 200,
    paidBy: 'me',
    activeFrom: '2026-10-01',
    includedUsedThisMonthMicroUSD: 1_480 * M,
    source: 'set-by-you',
  },
  {
    credentialId: 'cred-codex',
    cli: 'codex',
    label: 'ChatGPT sign-in',
    presetId: 'free',
    billing: 'subscription',
    feeMonthlyUSD: 0,
    paidBy: 'me',
    activeFrom: '2026-10-01',
    includedUsedThisMonthMicroUSD: 210 * M,
    source: 'set-by-you',
  },
  {
    credentialId: 'cred-cursor',
    cli: 'cursor-agent',
    label: 'Work account',
    presetId: 'teams',
    billing: 'subscription',
    includedMonthlyUSD: 200,
    paidBy: 'company',
    activeFrom: '2026-10-01',
    includedUsedThisMonthMicroUSD: 143 * M,
    source: 'from-provider',
  },
]

const BY_KIND = [
  row('chat', 96, 610, 9_800),
  row('agent-run', 412, 1_480, 18_200),
  row('process-run', 141, 520, 6_400),
  row('eval', 88, 160, 21_300),
  row('knowledge', 55, 90, 4_100),
  row('research', 38, 0, 3_600),
  row('check', 13, 45, 1_200),
  row('trainer', 9, 0, 640),
]

const BY_PROJECT_ALL = [
  row('p-tools', 213, 739, 16_300),
  row('p-backend', 170, 581, 13_040),
  row('p-ui', 119, 406, 9_130),
  row('p-knowledge', 102, 348, 7_820),
  row('p-wargames', 196, 667, 15_000),
  row('none', 52, 174, 3_910),
]

const BY_PROJECT_GROUP = [
  row('p-tools', 264, 899, 20_220),
  row('p-backend', 204, 696, 15_650),
  row('p-ui', 145, 493, 11_090),
  row('p-knowledge', 119, 406, 9_130),
  row('group', 77, 261, 5_870),
  row('p-desktop', 43, 145, 3_260),
]

const BY_MODEL = [
  row('cli:claude-code:anthropic:claude-opus-5-5', 0, 1_798, 19_570),
  row('cli:cursor-agent:cursor:auto', 0, 493, 7_830),
  row('cli:codex:openai:gpt-5-codex', 0, 203, 5_870),
  row('api::anthropic:claude-sonnet-5-5', 468, 0, 16_960),
  row('api::anthropic:claude-haiku-5-5', 179, 0, 11_740),
  row('api::openai:gpt-5-mini', 205, 0, 3_260),
]

const WEEKS = ['2026-11-16', '2026-11-23', '2026-11-30', '2026-12-07', '2026-12-14', '2026-12-21']
const WEEK_WEIGHTS = [0.12, 0.19, 0.22, 0.17, 0.21, 0.09]
const TOTAL = { billed: 852, included: 2_905, calls: 65_240 }

const OVER_TIME = WEEKS.map((week, i) =>
  row(
    week,
    TOTAL.billed * WEEK_WEIGHTS[i]!,
    TOTAL.included * WEEK_WEIGHTS[i]!,
    Math.round(TOTAL.calls * WEEK_WEIGHTS[i]!),
  ),
)

const UNPRICED = {
  calls: 14,
  byReason: reasons({ 'no-plan-set': 8, 'sign-in-unreadable': 4, 'no-price': 2 }),
}

const ALL_VIEW: UsageScopeView = {
  scope: { kind: 'all' },
  range: '30d',
  fromDay: '2026-11-22',
  toDay: '2026-12-21',
  bucket: 'week',
  totals: {
    spentMicroUSD: (TOTAL.billed + 200) * M,
    billedPerTokenMicroUSD: TOTAL.billed * M,
    planFeesMicroUSD: 200 * M,
    planFeesApportioned: false,
    includedListValueMicroUSD: TOTAL.included * M,
    overageListValueMicroUSD: 0,
    calls: TOTAL.calls,
    unpriced: UNPRICED,
  },
  plans: PLANS,
  byKind: BY_KIND,
  byProject: BY_PROJECT_ALL,
  byModel: BY_MODEL,
  overTime: OVER_TIME,
}

function shareOf(
  f: number,
  scope: UsageScopeView['scope'],
  byProject: UsageViewRow[],
): UsageScopeView {
  const fee = Math.round(200 * f * 0.9)
  return {
    ...ALL_VIEW,
    scope,
    totals: {
      spentMicroUSD: Math.round(TOTAL.billed * f + fee) * M,
      billedPerTokenMicroUSD: Math.round(TOTAL.billed * f * M),
      planFeesMicroUSD: fee * M,
      planFeesApportioned: true,
      includedListValueMicroUSD: Math.round(TOTAL.included * f * M),
      overageListValueMicroUSD: 0,
      calls: Math.round(TOTAL.calls * f),
      unpriced: { calls: 5, byReason: reasons({ 'no-plan-set': 3, 'no-price': 2 }) },
    },
    byKind: scaled(BY_KIND, f),
    byProject,
    byModel: scaled(BY_MODEL, f),
    overTime: scaled(OVER_TIME, f),
  }
}

const PROJECT_VIEW = shareOf(0.25, { kind: 'project', projectId: 'p-tools' }, [])

const GROUP_VIEW = shareOf(
  0.81,
  {
    kind: 'group',
    groupId: 'g-factory',
    projectIds: ['p-tools', 'p-backend', 'p-ui', 'p-knowledge', 'p-desktop'],
  },
  BY_PROJECT_GROUP,
)

const EMPTY_VIEW: UsageScopeView = {
  ...ALL_VIEW,
  range: '7d',
  fromDay: '2026-12-15',
  toDay: '2026-12-21',
  bucket: 'day',
  totals: {
    spentMicroUSD: 0,
    billedPerTokenMicroUSD: 0,
    planFeesMicroUSD: 0,
    planFeesApportioned: false,
    includedListValueMicroUSD: 0,
    overageListValueMicroUSD: 0,
    calls: 0,
    unpriced: { calls: 0, byReason: reasons() },
  },
  plans: [],
  byKind: [],
  byProject: [],
  byModel: [],
  overTime: [],
}

export const USAGE_PROJECT_TITLES: Readonly<Record<string, string>> = {
  'p-tools': 'thefactory-tools',
  'p-backend': 'thefactory-backend',
  'p-ui': 'thefactory-ui',
  'p-knowledge': 'thefactory-knowledge',
  'p-wargames': 'WarGames',
  'p-desktop': 'overseer-desktop',
}

export const USAGE_TARGETS: UsageScopeTargets = {
  project: { id: 'p-tools', title: 'thefactory-tools' },
  group: { id: 'g-factory', title: 'TheFactory' },
}

const HOUR_WEIGHTS = [1, 1, 0.5, 0.5, 0.5, 1, 2, 3, 5, 6, 7, 6, 4, 6, 7, 7, 6, 5, 4, 3, 3, 2, 2, 1]
const HOUR_TOTAL = HOUR_WEIGHTS.reduce((sum, w) => sum + w, 0)
const DAY_TOTAL = { billed: 205, included: 96, calls: 3_140 }

const HOURS = HOUR_WEIGHTS.map((w, i) => {
  const at = new Date(Date.UTC(2026, 11, 20, 13 + i)).toISOString()
  const f = w / HOUR_TOTAL
  return row(at, DAY_TOTAL.billed * f, DAY_TOTAL.included * f, Math.round(DAY_TOTAL.calls * f))
})

const DAY_SHARE = DAY_TOTAL.calls / TOTAL.calls

const ONE_DAY_VIEW: UsageScopeView = {
  ...ALL_VIEW,
  range: '1d',
  fromDay: '2026-12-20',
  toDay: '2026-12-21',
  bucket: 'hour',
  totals: {
    spentMicroUSD: DAY_TOTAL.billed * M,
    billedPerTokenMicroUSD: DAY_TOTAL.billed * M,
    planFeesMicroUSD: 0,
    planFeesApportioned: false,
    includedListValueMicroUSD: DAY_TOTAL.included * M,
    overageListValueMicroUSD: 0,
    calls: DAY_TOTAL.calls,
    unpriced: { calls: 2, byReason: reasons({ 'no-price': 2 }) },
  },
  byKind: scaled(BY_KIND, DAY_SHARE),
  byProject: scaled(BY_PROJECT_ALL, DAY_SHARE),
  byModel: scaled(BY_MODEL, DAY_SHARE),
  overTime: HOURS,
}

/** The view the backend would answer for a scope; the range only renames it, the figures stay — but 1 day reads its own hours. */
export function usageFixtureView(scope: UsageScopeChoice, range: UsageRange): UsageScopeView {
  const view = scope === 'project' ? PROJECT_VIEW : scope === 'group' ? GROUP_VIEW : ALL_VIEW
  if (range === '1d') return { ...ONE_DAY_VIEW, scope: view.scope }
  return { ...view, range }
}

/** The figures with what Anthropic billed past Overseer's own calls, once pulled. */
export const USAGE_PULLED_VIEW: UsageScopeView = {
  ...ALL_VIEW,
  byKind: [...BY_KIND, row('not-through-overseer:anthropic', 230, 0, 0)],
}

export const USAGE_EMPTY_VIEW = EMPTY_VIEW

/** One fixed state of Settings › Usage. */
export type UsagePageState = {
  id: string
  title: string
  description: string
  scope: UsageScopeChoice
  range: UsageRange
  by: UsageBreakdownBy
  computing?: boolean
  unpricedOpen?: boolean
  /** Nothing in the range, and no project or group active. */
  empty?: boolean
}

export const USAGE_PAGE_STATES: readonly UsagePageState[] = [
  {
    id: 'ready-all',
    title: 'All projects, 30 days',
    description:
      'Every call over 30 days: the five tiles, the plan chips, and the table by what each call was.',
    scope: 'all',
    range: '30d',
    by: 'kind',
  },
  {
    id: 'project-scope',
    title: 'One project',
    description:
      'The active project’s share: plan fees apportioned by its use (≈), and no project split.',
    scope: 'project',
    range: '30d',
    by: 'kind',
  },
  {
    id: 'group-scope',
    title: 'One group',
    description: 'The active group’s projects and its own calls, split as “Project in group”.',
    scope: 'group',
    range: '30d',
    by: 'project',
  },
  {
    id: 'computing',
    title: 'Working out a long range',
    description: 'While 3 months is worked out, the last figures stay, dimmed, beside the spinner.',
    scope: 'all',
    range: '3m',
    by: 'kind',
    computing: true,
  },
  {
    id: 'not-priced-open',
    title: 'Not priced, opened',
    description: 'The calls with no price, and why, in plain words.',
    scope: 'all',
    range: '30d',
    by: 'kind',
    unpricedOpen: true,
  },
  {
    id: 'by-project',
    title: 'Broken down by project',
    description: 'Every project, and Overseer’s own calls with no project.',
    scope: 'all',
    range: '30d',
    by: 'project',
  },
  {
    id: 'by-model',
    title: 'Broken down by model and CLI',
    description: 'Plan calls by CLI (included, ≈) and API calls billed per token.',
    scope: 'all',
    range: '30d',
    by: 'model',
  },
  {
    id: 'by-time',
    title: 'Broken down over time',
    description: 'One row a week, oldest first.',
    scope: 'all',
    range: '30d',
    by: 'time',
  },
  {
    id: 'one-day',
    title: 'The last 24 hours, by hour',
    description:
      '1 day, first in the range switch: the last 24 hours up to now, one row an hour, and only renewals dated today count as plans.',
    scope: 'all',
    range: '1d',
    by: 'time',
  },
  {
    id: 'empty',
    title: 'Nothing yet',
    description:
      'No calls in 7 days, no plan set, and no project or group active: both scope choices off.',
    scope: 'all',
    range: '7d',
    by: 'kind',
    empty: true,
  },
]
