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
import { FAKE_GROUPS, FAKE_PROJECTS } from '../../src/fakeBackend/fixtures/projects'
import type { FixtureRoutes } from './onFixtures'

const M = 1_000_000

const row = (key: string, billedUSD: number, includedUSD: number, calls: number): UsageViewRow => ({
  key,
  billedPerTokenMicroUSD: Math.round(billedUSD * M),
  includedListValueMicroUSD: Math.round(includedUSD * M),
  calls,
  unpricedCalls: 0,
})

type Figures = { billed: number; included: number; calls: number }

/** Whole parts of a total in proportion to the weights, adding up to it exactly: largest remainders get the rest. */
function apportion(total: number, weights: readonly number[]): number[] {
  const sum = weights.reduce((acc, w) => acc + w, 0)
  if (sum === 0) return weights.map(() => 0)
  const exact = weights.map((w) => (total * w) / sum)
  const parts = exact.map(Math.floor)
  const left = total - parts.reduce((acc, p) => acc + p, 0)
  const order = exact.map((e, i) => ({ rest: e - parts[i]!, i })).sort((a, b) => b.rest - a.rest)
  for (const { i } of order.slice(0, left)) parts[i]! += 1
  return parts
}

/** Rows shaped by the weights, each column adding up to the figures exactly. */
function fitted(weights: readonly UsageViewRow[], to: Figures): UsageViewRow[] {
  const billed = apportion(
    to.billed,
    weights.map((r) => r.billedPerTokenMicroUSD),
  )
  const included = apportion(
    to.included,
    weights.map((r) => r.includedListValueMicroUSD),
  )
  const calls = apportion(
    to.calls,
    weights.map((r) => r.calls),
  )
  return weights
    .map((r, i) => row(r.key, billed[i]!, included[i]!, calls[i]!))
    .filter((r) => r.calls > 0)
}

const figuresOf = (rows: readonly UsageViewRow[]): Figures => ({
  billed: rows.reduce((acc, r) => acc + r.billedPerTokenMicroUSD, 0) / M,
  included: rows.reduce((acc, r) => acc + r.includedListValueMicroUSD, 0) / M,
  calls: rows.reduce((acc, r) => acc + r.calls, 0),
})

const reasons = (over: Partial<Record<UsageUnpricedReason, number>> = {}) => ({
  'no-plan-set': 0,
  'no-price': 0,
  'tokens-incomplete': 0,
  'sign-in-unreadable': 0,
  ...over,
})

/** This month's figures of each provider account, inside the 30 days' own. */
export const USAGE_MONTH = {
  cursorIncludedUsedUSD: 143,
  anthropicCountedUSD: 470,
  anthropicBilledUSD: 520,
  openaiCountedUSD: 150,
} as const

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
    includedUsedThisMonthMicroUSD: USAGE_MONTH.cursorIncludedUsedUSD * M,
    source: 'set-by-you',
  },
]

/** Every call over the 30 days: each split below adds up to these. */
const TOTAL: Figures = { billed: 852, included: 2_540, calls: 65_240 }
const PLAN_FEES_USD = 200

/** The 30 days by model: the plan sign-ins at list price, the API keys billed per token. */
const BY_MODEL = fitted(
  [
    row('cli:claude-code:anthropic:claude-opus-5-5', 0, 2_050, 19_570),
    row('cli:cursor-agent:cursor:auto', 0, 200, 7_830),
    row('cli:codex:openai:gpt-5-codex', 0, 290, 5_870),
    row('api::anthropic:claude-sonnet-5-5', 468, 0, 16_960),
    row('api::anthropic:claude-haiku-5-5', 179, 0, 11_750),
    row('api::openai:gpt-5-mini', 205, 0, 3_260),
  ],
  TOTAL,
)

const KIND_WEIGHTS = [
  row('chat', 96, 610, 9_800),
  row('agent-run', 412, 1_480, 18_200),
  row('process-run', 141, 520, 6_400),
  row('eval', 88, 160, 21_300),
  row('knowledge', 55, 90, 4_100),
  row('research', 38, 0, 3_600),
  row('check', 13, 45, 1_200),
  row('trainer', 9, 0, 640),
]

/** Every project, the group's own calls and Overseer's: the group holds tools, backend, ui, knowledge and desktop. */
const BY_PROJECT_ALL = fitted(
  [
    row('p-tools', 200, 690, 15_300),
    row('p-backend', 160, 545, 12_240),
    row('p-ui', 112, 380, 8_560),
    row('p-knowledge', 96, 327, 7_340),
    row('p-wargames', 140, 476, 10_750),
    row('group', 60, 205, 4_600),
    row('p-desktop', 34, 116, 2_610),
    row('none', 50, 166, 3_840),
  ],
  TOTAL,
)

const GROUP_PROJECT_IDS = ['p-tools', 'p-backend', 'p-ui', 'p-knowledge', 'p-desktop']
const GROUP_KEYS = [...GROUP_PROJECT_IDS, 'group']

const WEEKS = ['2026-11-16', '2026-11-23', '2026-11-30', '2026-12-07', '2026-12-14', '2026-12-21']
const WEEK_WEIGHTS = [0.12, 0.19, 0.22, 0.17, 0.21, 0.09]
const WEEK_ROWS = WEEKS.map((week, i) =>
  row(week, WEEK_WEIGHTS[i]!, WEEK_WEIGHTS[i]!, WEEK_WEIGHTS[i]!),
)

const HOUR_WEIGHTS = [1, 1, 0.5, 0.5, 0.5, 1, 2, 3, 5, 6, 7, 6, 4, 6, 7, 7, 6, 5, 4, 3, 3, 2, 2, 1]
const HOUR_ROWS = HOUR_WEIGHTS.map((w, i) =>
  row(new Date(Date.UTC(2026, 11, 20, 13 + i)).toISOString(), w, w, w),
)

/** The last 24 hours: a busy day of the 30. */
const DAY_TOTAL: Figures = { billed: 41, included: 123, calls: 3_140 }
const DAY_BY_PROJECT = fitted(BY_PROJECT_ALL, DAY_TOTAL)

const UNPRICED = {
  all: {
    calls: 14,
    byReason: reasons({ 'no-plan-set': 8, 'sign-in-unreadable': 4, 'no-price': 2 }),
  },
  group: {
    calls: 9,
    byReason: reasons({ 'no-plan-set': 5, 'sign-in-unreadable': 2, 'no-price': 2 }),
  },
  project: { calls: 5, byReason: reasons({ 'no-plan-set': 3, 'no-price': 2 }) },
  day: { calls: 2, byReason: reasons({ 'no-price': 2 }) },
}

const SCOPES: Record<UsageScopeChoice, UsageScopeView['scope']> = {
  all: { kind: 'all' },
  project: { kind: 'project', projectId: 'p-tools' },
  group: { kind: 'group', groupId: 'g-factory', projectIds: GROUP_PROJECT_IDS },
}

/** A scope's projects of a split by project: none for one project, the group's own for a group. */
function projectsOf(scope: UsageScopeChoice, byProject: readonly UsageViewRow[]): UsageViewRow[] {
  if (scope === 'project') return []
  if (scope === 'group') return byProject.filter((r) => GROUP_KEYS.includes(r.key))
  return [...byProject]
}

/** A scope's figures out of a split by project. */
function scopeFigures(scope: UsageScopeChoice, byProject: readonly UsageViewRow[]): Figures {
  if (scope === 'project') return figuresOf(byProject.filter((r) => r.key === 'p-tools'))
  return figuresOf(projectsOf(scope, byProject))
}

/** One scope over 30 days: every split adds up to its tiles, plan fees shared out by plan use past all projects. */
function thirtyDays(scope: UsageScopeChoice): UsageScopeView {
  const figures = scopeFigures(scope, BY_PROJECT_ALL)
  const whole = scope === 'all'
  const fees = whole
    ? PLAN_FEES_USD
    : Math.round((PLAN_FEES_USD * figures.included) / TOTAL.included)
  return {
    scope: SCOPES[scope],
    range: '30d',
    fromDay: '2026-11-22',
    toDay: '2026-12-21',
    bucket: 'week',
    totals: {
      spentMicroUSD: (figures.billed + fees) * M,
      billedPerTokenMicroUSD: figures.billed * M,
      planFeesMicroUSD: fees * M,
      planFeesApportioned: !whole,
      includedListValueMicroUSD: figures.included * M,
      overageListValueMicroUSD: 0,
      calls: figures.calls,
      unpriced: UNPRICED[scope],
    },
    plans: PLANS,
    byKind: fitted(KIND_WEIGHTS, figures),
    byProject: projectsOf(scope, BY_PROJECT_ALL),
    byModel: whole ? BY_MODEL : fitted(BY_MODEL, figures),
    overTime: fitted(WEEK_ROWS, figures),
  }
}

/** One scope over the last 24 hours, by hour: no renewal fell in it. */
function oneDay(scope: UsageScopeChoice): UsageScopeView {
  const figures = scopeFigures(scope, DAY_BY_PROJECT)
  return {
    ...thirtyDays(scope),
    range: '1d',
    fromDay: '2026-12-20',
    toDay: '2026-12-21',
    bucket: 'hour',
    totals: {
      spentMicroUSD: figures.billed * M,
      billedPerTokenMicroUSD: figures.billed * M,
      planFeesMicroUSD: 0,
      planFeesApportioned: false,
      includedListValueMicroUSD: figures.included * M,
      overageListValueMicroUSD: 0,
      calls: figures.calls,
      unpriced: UNPRICED.day,
    },
    byKind: fitted(KIND_WEIGHTS, figures),
    byProject: projectsOf(scope, DAY_BY_PROJECT),
    byModel: fitted(BY_MODEL, figures),
    overTime: fitted(HOUR_ROWS, figures),
  }
}

const VIEWS: Record<UsageScopeChoice, UsageScopeView> = {
  all: thirtyDays('all'),
  project: thirtyDays('project'),
  group: thirtyDays('group'),
}

const DAY_VIEWS: Record<UsageScopeChoice, UsageScopeView> = {
  all: oneDay('all'),
  project: oneDay('project'),
  group: oneDay('group'),
}

const EMPTY_VIEW: UsageScopeView = {
  ...VIEWS.all,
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

/**
 * The projects and group a connected Usage reads, named as the fixed scenes
 * name them: thefactory-tools is the project opened, TheFactory its group.
 */
export const USAGE_SCOPE_ROUTES: FixtureRoutes = {
  '/api/v1/projects': () =>
    Object.entries(USAGE_PROJECT_TITLES).map(([id, title], index) => ({
      ...FAKE_PROJECTS[0]!,
      id,
      title,
      mainGroupId: GROUP_PROJECT_IDS.includes(id) ? USAGE_TARGETS.group!.id : undefined,
      updatedAt: new Date(Date.UTC(2026, 11, 21 - index)).toISOString(),
    })),
  '/api/v1/projects-groups': () => [
    {
      ...FAKE_GROUPS[0]!,
      id: USAGE_TARGETS.group!.id,
      title: USAGE_TARGETS.group!.title,
      projects: GROUP_PROJECT_IDS,
    },
  ],
}

/** The view the backend would answer for a scope; the range only renames it, the figures stay — but 1 day reads its own hours. */
export function usageFixtureView(scope: UsageScopeChoice, range: UsageRange): UsageScopeView {
  if (range === '1d') return DAY_VIEWS[scope]
  return { ...VIEWS[scope], range }
}

const NOT_THROUGH_OVERSEER_USD = USAGE_MONTH.anthropicBilledUSD - USAGE_MONTH.anthropicCountedUSD

/** The figures with what Anthropic billed past Overseer's own calls, once pulled: its own row, and in billed and spent. */
export const USAGE_PULLED_VIEW: UsageScopeView = {
  ...VIEWS.all,
  totals: {
    ...VIEWS.all.totals,
    spentMicroUSD: VIEWS.all.totals.spentMicroUSD + NOT_THROUGH_OVERSEER_USD * M,
    billedPerTokenMicroUSD: VIEWS.all.totals.billedPerTokenMicroUSD + NOT_THROUGH_OVERSEER_USD * M,
  },
  byKind: [
    ...VIEWS.all.byKind,
    row('not-through-overseer:anthropic', NOT_THROUGH_OVERSEER_USD, 0, 0),
  ],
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
    description:
      'The active group’s projects and its own calls, split as “Project in group”: the rows add up to the tiles.',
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
    description:
      'One row a week, oldest first; each bar is against the busiest week, so the quiet ones read at a glance.',
    scope: 'all',
    range: '30d',
    by: 'time',
  },
  {
    id: 'one-day',
    title: 'The last 24 hours, by hour',
    description:
      '1 day, first in the range switch: the last 24 hours up to now, one row an hour with its bar against the busiest hour, and only renewals dated today count as plans.',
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
