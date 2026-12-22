/**
 * Settings › Usage, worded once for web and native from the backend's
 * `UsageScopeView`: the scope and range switches, the five tiles, the plan
 * chips, why some calls have no price, and the one breakdown table. A list
 * value is an estimate, marked `≈`, never a charge. Pure.
 */

import type {
  BillingBasis,
  LLMCallKind,
  UsageRange,
  UsageScopeView,
  UsageUnpricedReason,
  UsageViewPlan,
  UsageViewRow,
} from 'thefactory-tools/types'
import {
  CLI_PLAN_PRESETS,
  USAGE_VIEW_GROUP_KEY,
  USAGE_VIEW_NO_PROJECT_KEY,
} from 'thefactory-tools/constants'

import { cliPlanOrdinal } from './cliPlanDates'
import { PROVIDER_BILLING_NAMES } from './providerBillingConstants'
import type { ProviderBillingProvider } from './providerBillingTypes'
import {
  USAGE_BUCKET_AGO,
  USAGE_BUCKET_COLUMN,
  USAGE_CLI_LABELS,
  USAGE_CLI_PROVIDERS,
  USAGE_ESTIMATE_MARK,
  USAGE_KIND_LABELS,
  USAGE_NONE,
  USAGE_OUTSIDE_KEY_PREFIX,
  USAGE_RANGE_OPTIONS,
  USAGE_TEXT,
  USAGE_UNPRICED_LABELS,
} from './usagePageConstants'
import type {
  UsageBreakdownBy,
  UsagePageView,
  UsagePlanChip,
  UsageProjectTitles,
  UsageScopeChoice,
  UsageScopeTargets,
  UsageSwitchOption,
  UsageTableRowView,
  UsageTableView,
  UsageTile,
  UsageUnpricedView,
} from './usagePageTypes'

const MICRO_USD_PER_USD = 1_000_000
const CENTS_BELOW_USD = 1
const COUNT = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 })
const MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
]
const WHOLE_USD = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 })

const BILLING_LABELS: Record<BillingBasis, string> = {
  subscription: 'Plan',
  metered: 'Per token',
  free: 'Free',
}

/** Micro-USD as the page shows money: `$0`, `$0.41`, `$9`, `$1,480`; a charge under a cent `<$0.01`. */
export function usageMoney(microUSD: number): string {
  const usd = microUSD / MICRO_USD_PER_USD
  if (usd <= 0) return '$0'
  if (usd < 0.01) return '<$0.01'
  if (usd < CENTS_BELOW_USD) return `$${usd.toFixed(2)}`
  return `$${WHOLE_USD.format(usd)}`
}

const usdMoney = (usd: number): string => usageMoney(usd * MICRO_USD_PER_USD)

const estimate = (microUSD: number): string => `${USAGE_ESTIMATE_MARK} ${usageMoney(microUSD)}`

/** A range's plain name: `30 days`, `All time`. */
export function usageRangeLabel(range: UsageRange): string {
  return USAGE_RANGE_OPTIONS.find((o) => o.value === range)?.label ?? range
}

/** The scope switch: everything, the active project, the active group; a choice with nothing active disabled. */
export function usageScopeOptions(
  targets: UsageScopeTargets,
): UsageSwitchOption<UsageScopeChoice>[] {
  const option = (value: UsageScopeChoice, label: string, active: boolean) =>
    active ? { value, label } : { value, label, disabled: true }
  return [
    { value: 'all', label: USAGE_TEXT.allProjects },
    option('project', USAGE_TEXT.project(targets.project?.title), !!targets.project),
    option('group', USAGE_TEXT.group(targets.group?.title), !!targets.group),
  ]
}

/** The scope a choice reads: `all` when its project or group is no longer active. */
export function usageEffectiveScope(
  choice: UsageScopeChoice,
  targets: UsageScopeTargets,
): UsageScopeChoice {
  if (choice === 'project' && !targets.project) return 'all'
  if (choice === 'group' && !targets.group) return 'all'
  return choice
}

/** The `scope` query of `GET /usage`: `all`, `project:<id>`, `group:<id>`. */
export function usageScopeParam(choice: UsageScopeChoice, targets: UsageScopeTargets): string {
  const scope = usageEffectiveScope(choice, targets)
  if (scope === 'project' && targets.project) return `project:${targets.project.id}`
  if (scope === 'group' && targets.group) return `group:${targets.group.id}`
  return 'all'
}

/** The breakdown switch: the project split is named for a group, and hidden in a project scope. */
export function usageBreakdownOptions(
  scope: UsageScopeChoice,
): UsageSwitchOption<UsageBreakdownBy>[] {
  const options: UsageSwitchOption<UsageBreakdownBy>[] = [
    { value: 'kind', label: USAGE_TEXT.by.kind },
  ]
  if (scope !== 'project') {
    options.push({
      value: 'project',
      label: scope === 'group' ? USAGE_TEXT.by.projectInGroup : USAGE_TEXT.by.project,
    })
  }
  options.push({ value: 'model', label: USAGE_TEXT.by.model })
  options.push({ value: 'time', label: USAGE_TEXT.by.time })
  return options
}

/** The split the table reads: the kinds when the project split is hidden. */
export function usageEffectiveBreakdown(
  by: UsageBreakdownBy,
  scope: UsageScopeChoice,
): UsageBreakdownBy {
  return by === 'project' && scope === 'project' ? 'kind' : by
}

const cliLabel = (cli: string): string => USAGE_CLI_LABELS[cli] ?? cli

function presetLabel(plan: Pick<UsageViewPlan, 'cli' | 'presetId' | 'billing'>): string {
  const presets = plan.cli
    ? (CLI_PLAN_PRESETS as Readonly<Record<string, readonly { id: string; label: string }[]>>)[
        plan.cli
      ]
    : undefined
  const preset = plan.presetId ? presets?.find((p) => p.id === plan.presetId) : undefined
  return preset?.label ?? BILLING_LABELS[plan.billing]
}

const planName = (plan: UsageViewPlan): string => (plan.cli ? cliLabel(plan.cli) : plan.label)

/** A `YYYY-MM-DD` day as the page names it: `24 Sep`, with its year when `today` is given and falls in another. */
export function usageDay(day: string, today?: string): string {
  const [year, month, date] = day.split('-')
  const name = `${Number(date)} ${MONTH_NAMES[Number(month) - 1]}`
  return today !== undefined && today.slice(0, 4) !== year ? `${name} ${year}` : name
}

const planDay = (day: string): string => usageDay(day)

function planChip(plan: UsageViewPlan): UsagePlanChip {
  const parts = [planName(plan), presetLabel(plan)]
  if (plan.includedMonthlyUSD !== undefined) {
    parts.push(
      USAGE_TEXT.includedUsed(
        usageMoney(plan.includedUsedThisMonthMicroUSD),
        usdMoney(plan.includedMonthlyUSD),
      ),
    )
  } else if (plan.feeMonthlyUSD !== undefined) {
    parts.push(
      plan.feeMonthlyUSD > 0
        ? plan.renewDay
          ? USAGE_TEXT.onThe(usdMoney(plan.feeMonthlyUSD), cliPlanOrdinal(plan.renewDay))
          : USAGE_TEXT.aMonth(usdMoney(plan.feeMonthlyUSD))
        : usdMoney(0),
    )
  }
  const provider = plan.cli ? (USAGE_CLI_PROVIDERS[plan.cli] ?? cliLabel(plan.cli)) : plan.label
  parts.push(plan.source === 'set-by-you' ? USAGE_TEXT.setByYou : USAGE_TEXT.fromProvider(provider))
  if (plan.resumesOn) parts.push(USAGE_TEXT.pausedUntil(planDay(plan.resumesOn)))
  else if (plan.endsOn) parts.push(USAGE_TEXT.ends(planDay(plan.endsOn)))
  else if (plan.activeTo) parts.push(USAGE_TEXT.until(planDay(plan.activeTo)))
  return {
    key: `${plan.credentialId}:${plan.activeFrom}`,
    text: parts.join(' · '),
    tone: plan.source,
  }
}

function plansSub(view: UsageScopeView): string {
  const { tiles } = USAGE_TEXT
  if (view.totals.planFeesApportioned) return tiles.plansShared
  if (view.range === '1d' && view.totals.planFeesMicroUSD === 0) return tiles.noRenewalToday
  const paid = view.plans.filter((p) => p.paidBy === 'me' && (p.feeMonthlyUSD ?? 0) > 0)
  if (paid.length === 0) return tiles.plansNone
  if (paid.length > 1) return tiles.plansMany(paid.length)
  const only = paid[0]!
  return [planName(only), presetLabel(only), USAGE_TEXT.aMonth(usdMoney(only.feeMonthlyUSD!))].join(
    ' · ',
  )
}

function tilesOf(view: UsageScopeView): UsageTile[] {
  const { totals } = view
  const { tiles } = USAGE_TEXT
  const shared = totals.planFeesApportioned ? `${USAGE_ESTIMATE_MARK} ` : ''
  return [
    {
      key: 'spent',
      label: tiles.spent,
      value: `${shared}${usageMoney(totals.spentMicroUSD)}`,
      sub: tiles.spentSub,
    },
    {
      key: 'billed',
      label: tiles.billed,
      value: usageMoney(totals.billedPerTokenMicroUSD),
      sub: tiles.billedSub,
    },
    {
      key: 'plans',
      label: tiles.plans,
      value: `${shared}${usageMoney(totals.planFeesMicroUSD)}`,
      sub: plansSub(view),
    },
    {
      key: 'included',
      label: tiles.included,
      value: estimate(totals.includedListValueMicroUSD),
      sub:
        totals.overageListValueMicroUSD > 0
          ? tiles.overage(estimate(totals.overageListValueMicroUSD))
          : tiles.includedSub,
    },
    {
      key: 'calls',
      label: tiles.calls,
      value: COUNT.format(totals.calls),
      sub: tiles.callsSub,
    },
  ]
}

const callCount = (n: number): string => USAGE_TEXT.calls(COUNT.format(n), n === 1)

function unpricedOf(view: UsageScopeView): UsageUnpricedView {
  const { calls, byReason } = view.totals.unpriced
  const reasons = (Object.entries(byReason) as [UsageUnpricedReason, number][])
    .filter(([, n]) => n > 0)
    .sort((a, b) => b[1] - a[1])
    .map(([reason, n]) => ({
      reason,
      text: `${COUNT.format(n)} × ${USAGE_UNPRICED_LABELS[reason]}`,
    }))
  return { calls, count: calls > 0 ? callCount(calls) : USAGE_TEXT.noneUnpriced, reasons }
}

function projectName(key: string, titles: UsageProjectTitles): string {
  if (key === USAGE_VIEW_NO_PROJECT_KEY) return USAGE_TEXT.noProject
  if (key === USAGE_VIEW_GROUP_KEY) return USAGE_TEXT.groupItself
  return titles[key] ?? key
}

function modelName(key: string): string {
  const [source = '', cli = '', , ...model] = key.split(':')
  const name = model.join(':')
  if (source === 'cli' && cli) return `${cliLabel(cli)} · ${name}`
  return `${USAGE_TEXT.api} · ${name}`
}

const isOutside = (row: UsageViewRow): boolean => row.key.startsWith(USAGE_OUTSIDE_KEY_PREFIX)

function kindName(key: string): string {
  if (key.startsWith(USAGE_OUTSIDE_KEY_PREFIX)) {
    const provider = key.slice(USAGE_OUTSIDE_KEY_PREFIX.length)
    return USAGE_TEXT.notThroughOverseer(
      PROVIDER_BILLING_NAMES[provider as ProviderBillingProvider] ?? provider,
    )
  }
  return USAGE_KIND_LABELS[key as LLMCallKind] ?? key
}

const weight = (row: UsageViewRow): number =>
  row.billedPerTokenMicroUSD + row.includedListValueMicroUSD

/**
 * The table's rows worded, each with its bar: a part of the whole, or — over
 * time, where every bucket is a small part — a part of the busiest row.
 */
function tableRows(
  rows: readonly UsageViewRow[],
  name: (row: UsageViewRow, index: number) => string,
  scale: 'whole' | 'busiest' = 'whole',
): UsageTableRowView[] {
  const byMoney = rows.some((r) => weight(r) > 0)
  const measure = byMoney ? weight : (r: UsageViewRow) => r.calls
  const total =
    scale === 'busiest'
      ? rows.reduce((most, r) => Math.max(most, measure(r)), 0)
      : rows.reduce((sum, r) => sum + measure(r), 0)
  return rows.map((row, index) => {
    const part = total > 0 ? (100 * measure(row)) / total : 0
    return {
      key: row.key,
      name: name(row, index),
      billed: usageMoney(row.billedPerTokenMicroUSD),
      included:
        row.includedListValueMicroUSD > 0 ? estimate(row.includedListValueMicroUSD) : USAGE_NONE,
      calls: isOutside(row) ? USAGE_NONE : COUNT.format(row.calls),
      share: part > 0 ? Math.max(1, Math.round(part)) : 0,
      ...(isOutside(row) ? { outside: true } : {}),
    }
  })
}

function tableOf(
  view: UsageScopeView,
  asked: UsageBreakdownBy,
  titles: UsageProjectTitles,
  empty: boolean,
): UsageTableView {
  const by = usageEffectiveBreakdown(asked, view.scope.kind)
  const called = (rows: readonly UsageViewRow[]) =>
    empty ? [] : rows.filter((r) => r.calls > 0 || (isOutside(r) && weight(r) > 0))
  const shareColumn = USAGE_TEXT.columns.share
  switch (by) {
    case 'kind':
      return {
        by,
        firstColumn: USAGE_TEXT.by.kind,
        shareColumn,
        rows: tableRows(called(view.byKind), (r) => kindName(r.key)),
      }
    case 'project':
      return {
        by,
        firstColumn:
          view.scope.kind === 'group' ? USAGE_TEXT.by.projectInGroup : USAGE_TEXT.by.project,
        shareColumn,
        rows: tableRows(called(view.byProject), (r) => projectName(r.key, titles)),
      }
    case 'model':
      return {
        by,
        firstColumn: USAGE_TEXT.by.model,
        shareColumn,
        rows: tableRows(called(view.byModel), (r) => modelName(r.key)),
      }
    case 'time': {
      const rows = empty ? [] : view.overTime
      const ago = USAGE_BUCKET_AGO[view.bucket]
      return {
        by,
        firstColumn: USAGE_BUCKET_COLUMN[view.bucket],
        shareColumn: USAGE_TEXT.columns.vsBusiest,
        rows: tableRows(rows, (_, index) => ago(rows.length - 1 - index), 'busiest'),
      }
    }
  }
}

/** The whole page, worded from one view and the split the person picked. */
export function usagePageView(
  view: UsageScopeView,
  by: UsageBreakdownBy,
  titles: UsageProjectTitles,
): UsagePageView {
  const empty = view.totals.calls === 0
  return {
    tiles: tilesOf(view),
    plans: view.plans.map(planChip),
    unpriced: unpricedOf(view),
    table: tableOf(view, by, titles, empty),
    empty,
  }
}
