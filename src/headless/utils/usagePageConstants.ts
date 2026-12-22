import type {
  LLMCallKind,
  UsageBucket,
  UsageRange,
  UsageUnpricedReason,
} from 'thefactory-tools/types'

import { CLI_AUTH_STATUS_EVENT, LLM_CONFIGS_EVENT } from './credentialStoreEventConstants'
import type { UsageBreakdownBy, UsageRangeOption, UsageScopeChoice } from './usagePageTypes'

export const USAGE_RANGE_OPTIONS: readonly UsageRangeOption[] = [
  { value: '1d', label: '1 day' },
  { value: '7d', label: '7 days' },
  { value: '30d', label: '30 days' },
  { value: '3m', label: '3 months' },
  { value: '1y', label: '1 year' },
  { value: 'all', label: 'All time' },
]

export const USAGE_DEFAULT_RANGE: UsageRange = '30d'
export const USAGE_DEFAULT_SCOPE: UsageScopeChoice = 'all'
export const USAGE_DEFAULT_BREAKDOWN: UsageBreakdownBy = 'kind'

export const USAGE_KIND_LABELS: Record<LLMCallKind, string> = {
  chat: 'Chats',
  'agent-run': 'Agent runs',
  'process-run': 'Process runs',
  eval: 'Evals & benchmarks',
  knowledge: 'Knowledge runs',
  research: 'Research & recommend',
  check: 'Checks & sign-off',
  trainer: 'Model trainer',
  other: 'Other',
}

export const USAGE_UNPRICED_LABELS: Record<UsageUnpricedReason, string> = {
  'no-plan-set': 'on a sign-in with no plan set',
  'no-price': 'model missing from the price table',
  'tokens-incomplete': 'token counts incomplete',
  'sign-in-unreadable': 'sign-in unreadable, plan not known',
}

/** How a CLI is named on the page. */
export const USAGE_CLI_LABELS: Readonly<Record<string, string>> = {
  'claude-code': 'Claude Code',
  codex: 'Codex',
  'cursor-agent': 'Cursor',
  antigravity: 'Antigravity',
}

/** Who a CLI's usage would be pulled from. */
export const USAGE_CLI_PROVIDERS: Readonly<Record<string, string>> = {
  'claude-code': 'Anthropic',
  codex: 'OpenAI',
  'cursor-agent': 'Cursor',
  antigravity: 'Google',
}

export const USAGE_BUCKET_COLUMN: Record<UsageBucket, string> = {
  hour: 'Hour',
  day: 'Day',
  week: 'Week',
  month: 'Month',
}

/** An over-time row's name, by how many buckets before the last one it starts. */
export const USAGE_BUCKET_AGO: Record<UsageBucket, (ago: number) => string> = {
  hour: (ago) => (ago === 0 ? 'This hour' : ago === 1 ? '1 hour ago' : `${ago} hours ago`),
  day: (ago) => (ago === 0 ? 'Today' : ago === 1 ? '1 day ago' : `${ago} days ago`),
  week: (ago) => (ago === 0 ? 'This week' : ago === 1 ? '1 week ago' : `${ago} weeks ago`),
  month: (ago) => (ago === 0 ? 'This month' : ago === 1 ? '1 month ago' : `${ago} months ago`),
}

/** A What-it-was row of what a provider billed past Overseer's own calls: the prefix, then the provider. */
export const USAGE_OUTSIDE_KEY_PREFIX = 'not-through-overseer:'

export const USAGE_ESTIMATE_MARK = '≈'
export const USAGE_NONE = '—'

export const USAGE_TEXT = {
  title: 'Usage',
  intro:
    'Every LLM call Overseer made: chats, runs, evals, knowledge runs, research. Billed per token is what API keys were charged; plans are what your subscriptions cost; ≈ is list price, an estimate.',
  scopeLabel: 'Scope',
  rangeLabel: 'Range',
  allProjects: 'All projects',
  project: (title?: string) => (title ? `Project: ${title}` : 'Project'),
  group: (title?: string) => (title ? `Group: ${title}` : 'Group'),
  workingOut: (range: string) => `Working out ${range.toLowerCase()}…`,
  plans: 'Plans',
  noPlans: 'None set',
  changePlans: 'Change in Settings › CLIs',
  setPlans: 'Set plans in Settings › CLIs',
  notPriced: 'Not priced:',
  unpricedTitle: 'Calls with no price, and why',
  breakDownBy: 'Break down by',
  by: {
    kind: 'What it was',
    project: 'Project',
    projectInGroup: 'Project in group',
    model: 'Model & CLI',
    time: 'Over time',
  },
  columns: {
    billed: 'Billed per token',
    included: 'Included in plans',
    calls: 'Calls',
    share: 'Share',
    vsBusiest: 'vs busiest',
  },
  tiles: {
    spent: 'Spent',
    spentSub: 'billed per token + plans',
    billed: 'Billed per token',
    billedSub: 'API keys, metered',
    plans: 'Plans',
    plansShared: 'share of plan fees, by use',
    plansNone: 'no plan you pay for',
    noRenewalToday: 'no renewal in the last 24 hours',
    plansMany: (n: number) => `${n} plans you pay for`,
    included: 'Included in plans',
    includedSub: 'plan usage at API list price',
    overage: (amount: string) => `${amount} past what plans include`,
    calls: 'Calls',
    callsSub: 'every call, priced or not',
  },
  calls: (n: string, one: boolean) => (one ? `${n} call` : `${n} calls`),
  noneUnpriced: 'none',
  setByYou: 'set by you',
  until: (day: string) => `until ${day}`,
  ends: (day: string) => `ends ${day}`,
  pausedUntil: (day: string) => `paused until ${day}`,
  fromProvider: (provider: string) => `from ${provider}`,
  aMonth: (fee: string) => `${fee} a month`,
  onThe: (fee: string, nth: string) => `${fee} on the ${nth}`,
  includedUsed: (used: string, limit: string) => `${used} of ${limit} included used`,
  noProject: 'Overseer itself (no project)',
  notThroughOverseer: (provider: string) => `Not made through Overseer (from ${provider})`,
  groupItself: 'Group itself (group chats, group runs)',
  api: 'API',
  empty: 'No LLM calls in this range.',
  reading: 'Reading usage…',
} as const

export const USAGE_LOAD_FAILED = 'Could not read usage'
export const USAGE_UPDATED_EVENT = 'usage:summaries-updated'

/** Broadcasts after which a CLI sign-in's plan may have changed elsewhere: Usage reads again. */
export const USAGE_CLI_BROADCASTS: readonly string[] = [CLI_AUTH_STATUS_EVENT]

/** Broadcasts after which an LLM config's plan may have changed elsewhere: Usage reads again. */
export const USAGE_LLM_CONFIG_BROADCASTS: readonly string[] = [LLM_CONFIGS_EVENT]
