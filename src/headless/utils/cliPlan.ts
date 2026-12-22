/**
 * A CLI sign-in's plan, worded once for web and native: the Plan select's
 * presets, the plan chip and this month's use, the fields a company plan asks
 * for, and whether its provider's usage can be read. Pure.
 */

import type { CliPlan, CliPlanPaidBy, CliPlanPreset, UsageViewPlan } from 'thefactory-tools/types'
import { CLI_PLAN_PRESETS } from 'thefactory-tools/constants'

import { CLI_PLAN_NOT_SET, CLI_PLAN_PROVIDER_TEXT, CLI_PLAN_TEXT } from './cliPlanConstants'
import type {
  CliPlanField,
  CliPlanFieldContext,
  CliPlanPresetOption,
  CliPlanProviderUsageState,
  CliPlanSinceOffer,
  CliPlanUncovered,
  CliPlanView,
  CliPlanViewInput,
} from './cliPlanTypes'
import {
  cliPlanDayFromText,
  cliPlanDayText,
  cliPlanOrdinal,
  cliPlanRenewalBefore,
  cliPlanRenewalOnOrAfter,
  cliPlanRenewalOnOrBefore,
} from './cliPlanDates'
import { usageMoney } from './usagePage'
import { USAGE_CLI_LABELS, USAGE_CLI_PROVIDERS } from './usagePageConstants'

const MICRO_USD_PER_USD = 1_000_000
const COUNT = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 })
const AMOUNT = /^\$?\s*(\d{1,3}(?:,\d{3})+|\d+)(\.\d+)?$/

const usd = (amount: number): string => usageMoney(amount * MICRO_USD_PER_USD)

function presetsOf(cli: string): readonly CliPlanPreset[] {
  return (CLI_PLAN_PRESETS as Readonly<Record<string, readonly CliPlanPreset[]>>)[cli] ?? []
}

const presetOf = (cli: string, presetId: string | undefined): CliPlanPreset | undefined =>
  presetId ? presetsOf(cli).find((p) => p.id === presetId) : undefined

function presetOptionLabel(preset: CliPlanPreset): string {
  if (preset.billing === 'metered') return CLI_PLAN_TEXT.perTokenOption(preset.label)
  if (preset.feeMonthlyUSD && preset.feeMonthlyUSD > 0) {
    return `${preset.label} · ${CLI_PLAN_TEXT.aMonth(usd(preset.feeMonthlyUSD))}`
  }
  return preset.label
}

/** The Plan select of a CLI: no plan first, then its presets. */
export function cliPlanPresetOptions(cli: string): CliPlanPresetOption[] {
  return [
    { value: CLI_PLAN_NOT_SET, label: CLI_PLAN_TEXT.notSet },
    ...presetsOf(cli).map((p) => ({ value: p.id, label: presetOptionLabel(p) })),
  ]
}

/**
 * The plan a picked preset stands for, or none. A seat that may be a
 * company's starts paid by the company; an included spend or payer already
 * given is kept where the preset asks for it.
 */
export function cliPlanFromPreset(
  cli: string,
  presetId: string,
  previous?: CliPlan,
  uncovered?: CliPlanUncovered,
): CliPlan | undefined {
  const preset = presetOf(cli, presetId)
  if (!preset) return undefined
  const included = preset.askIncluded ? previous?.includedMonthlyUSD : preset.includedMonthlyUSD
  return {
    presetId: preset.id,
    billing: preset.billing,
    ...(preset.feeMonthlyUSD !== undefined ? { feeMonthlyUSD: preset.feeMonthlyUSD } : {}),
    ...(included !== undefined ? { includedMonthlyUSD: included } : {}),
    paidBy: preset.askPaidBy ? (previous?.paidBy ?? 'company') : 'me',
    ...(!previous && uncovered && !uncovered.beforeDay ? { since: uncovered.firstDay } : {}),
  }
}

const RENEW_DAY = /^\d{1,2}$/

function withoutKeys(plan: CliPlan, keys: readonly (keyof CliPlan)[]): CliPlan {
  const next = { ...plan }
  for (const key of keys) delete next[key]
  return next
}

/**
 * The plan with one of its day fields typed, or `null` when the text is
 * refused: since is a day up to today, before the plan ends; the renewal day
 * is 1–31, blank for since's day; the end is after since, blank for no end and
 * no pause; the resumption is after the end, blank for a plan cancelled.
 */
export function cliPlanWithField(
  plan: CliPlan,
  field: CliPlanField,
  text: string,
  { today, since }: CliPlanFieldContext,
): CliPlan | null {
  const typed = text.trim()
  switch (field) {
    case 'since': {
      const day = cliPlanDayFromText(typed, today, 'past')
      if (!day || (plan.endsOn && day >= plan.endsOn)) return null
      return { ...plan, since: day }
    }
    case 'renewDay': {
      if (typed === '') return withoutKeys(plan, ['renewDay'])
      const day = Number(typed)
      return RENEW_DAY.test(typed) && day >= 1 && day <= 31 ? { ...plan, renewDay: day } : null
    }
    case 'endsOn': {
      if (typed === '') return withoutKeys(plan, ['endsOn', 'resumesOn'])
      const day = cliPlanDayFromText(typed, today, 'any')
      const from = plan.since ?? since
      if (!day || (from && day <= from) || (plan.resumesOn && plan.resumesOn <= day)) return null
      return { ...plan, endsOn: day }
    }
    case 'resumesOn': {
      if (typed === '') return withoutKeys(plan, ['resumesOn'])
      const day = cliPlanDayFromText(typed, today, 'any')
      if (!day || !plan.endsOn || day <= plan.endsOn) return null
      return { ...plan, resumesOn: day }
    }
  }
}

/** The plan with the day it began. */
export function cliPlanWithSince(plan: CliPlan, since: string): CliPlan {
  return { ...plan, since }
}

/**
 * The day a sign-in's plan began: the plan's own, else the first day of its
 * open period in a usage view. Unknown without either.
 */
export function cliPlanSinceOf(
  plan: CliPlan | undefined,
  periods: readonly PlanPeriodStart[] | undefined,
  credentialId: string,
): string | undefined {
  if (!plan) return undefined
  return (
    plan.since ??
    periods?.find((p) => p.credentialId === credentialId && p.activeTo === undefined)?.activeFrom
  )
}

/**
 * The plan with the included spend typed: blank clears it. Only a plain amount
 * is read — digits, at most one decimal point, an optional leading `$`, commas
 * only between thousands; anything else is `null`, and nothing is to be saved.
 */
export function cliPlanWithIncluded(plan: CliPlan, text: string): CliPlan | null {
  const trimmed = text.trim()
  if (trimmed === '') {
    const { includedMonthlyUSD: _cleared, ...rest } = plan
    return rest
  }
  const match = AMOUNT.exec(trimmed)
  if (!match) return null
  return {
    ...plan,
    includedMonthlyUSD: Number(`${match[1]!.replace(/,/g, '')}${match[2] ?? ''}`),
  }
}

/** The plan with who pays it. */
export function cliPlanWithPaidBy(plan: CliPlan, paidBy: CliPlanPaidBy): CliPlan {
  return { ...plan, paidBy }
}

function chipOf(cli: string, plan: CliPlan | undefined, today: string): string {
  if (!plan) return CLI_PLAN_TEXT.noPlan
  const label = presetOf(cli, plan.presetId)?.label ?? CLI_PLAN_TEXT.plan
  const detail = plan.resumesOn
    ? CLI_PLAN_TEXT.pausedUntil(cliPlanDayText(plan.resumesOn, today))
    : plan.endsOn
      ? CLI_PLAN_TEXT.ends(cliPlanDayText(plan.endsOn, today))
      : plan.includedMonthlyUSD !== undefined
        ? CLI_PLAN_TEXT.included(usd(plan.includedMonthlyUSD))
        : plan.billing === 'metered'
          ? CLI_PLAN_TEXT.perToken
          : plan.feeMonthlyUSD !== undefined
            ? plan.feeMonthlyUSD > 0
              ? CLI_PLAN_TEXT.aMonth(usd(plan.feeMonthlyUSD))
              : usd(0)
            : undefined
  return detail ? `${label} · ${detail}` : label
}

function usedOf(plan: CliPlan | undefined, used: number | undefined): string {
  if (!plan || plan.billing === 'metered' || used === undefined) return ''
  if (plan.includedMonthlyUSD !== undefined) {
    return CLI_PLAN_TEXT.includedUsed(usageMoney(used), usd(plan.includedMonthlyUSD))
  }
  return CLI_PLAN_TEXT.usedThisMonth(usageMoney(used))
}

function providerState(plan: CliPlan | undefined, pulled: boolean): CliPlanProviderUsageState {
  if (pulled) return 'pulled'
  if (!plan || plan.billing !== 'subscription' || plan.feeMonthlyUSD === 0) return 'nothing-to-pull'
  return 'not-offered'
}

function offerOf(
  today: string,
  uncovered: CliPlanViewInput['uncovered'],
  since: string | undefined,
): CliPlanSinceOffer | undefined {
  if (!uncovered?.beforeDay || uncovered.calls <= 0) return undefined
  const first = cliPlanDayText(uncovered.firstDay, today)
  return {
    text: CLI_PLAN_TEXT.offer(
      COUNT.format(uncovered.calls),
      uncovered.calls === 1,
      cliPlanDayText(uncovered.beforeDay, today),
      first,
      uncovered.beforeDay !== since,
    ),
    button: CLI_PLAN_TEXT.countFrom(first),
    coverFrom: uncovered.firstDay,
  }
}

/** The plan bills every month: not one billed per token, nor a free one. */
const renewsOf = (plan: CliPlan | undefined): boolean =>
  !!plan && plan.billing !== 'metered' && plan.feeMonthlyUSD !== 0

/** From when runs before the plan's start count under it: only a day before since. */
const coveredEarlierOf = (plan: CliPlan | undefined, since: string | undefined) =>
  plan?.coveredFrom && since && plan.coveredFrom < since ? plan.coveredFrom : undefined

function noteOf(
  plan: CliPlan | undefined,
  since: string | undefined,
  renewDay: number | undefined,
  today: string,
  offered: boolean,
): string {
  if (!plan || !since || renewDay === undefined || plan.billing === 'metered') return ''
  if (offered) return CLI_PLAN_TEXT.sinceWasPicked
  const day = (d: string) => cliPlanDayText(d, today)
  const included = coveredEarlierOf(plan, since)
    ? ''
    : CLI_PLAN_TEXT.includedFrom(day(plan.coveredFrom ?? since))
  if (!renewsOf(plan)) return included
  if (plan.endsOn && plan.resumesOn) {
    return CLI_PLAN_TEXT.pausedNote(
      day(cliPlanRenewalOnOrAfter(plan.endsOn, renewDay)),
      day(plan.resumesOn),
    )
  }
  if (plan.endsOn) {
    return CLI_PLAN_TEXT.endingNote(
      day(cliPlanRenewalBefore(plan.endsOn, renewDay)),
      day(plan.endsOn),
    )
  }
  const first = cliPlanRenewalOnOrBefore(since, renewDay)
  const charged =
    plan.feeMonthlyUSD && plan.feeMonthlyUSD > 0
      ? CLI_PLAN_TEXT.chargedNote(
          usd(plan.feeMonthlyUSD),
          cliPlanOrdinal(renewDay),
          first !== since ? { paid: day(first), since: day(since) } : undefined,
        )
      : CLI_PLAN_TEXT.renewsNote(cliPlanOrdinal(renewDay))
  return included ? `${charged} ${included}` : charged
}

/** A sign-in's plan row, worded. */
export function cliPlanView({
  cli,
  plan,
  usedThisMonthMicroUSD,
  pulled = false,
  since,
  today = new Date().toISOString().slice(0, 10),
  uncovered,
}: CliPlanViewInput): CliPlanView {
  const offer = offerOf(today, uncovered, since)
  const coveredEarlier = coveredEarlierOf(plan, since)
  const renewDay = plan && since ? (plan.renewDay ?? Number(since.slice(8, 10))) : undefined
  const dayText = (day: string | undefined) => (day ? cliPlanDayText(day, today) : '')
  const preset = presetOf(cli, plan?.presetId)
  const state = providerState(plan, pulled)
  return {
    chip: chipOf(cli, plan, today),
    used: usedOf(plan, usedThisMonthMicroUSD),
    options: cliPlanPresetOptions(cli),
    presetId: plan?.presetId ?? CLI_PLAN_NOT_SET,
    askIncluded: preset?.askIncluded === true,
    askPaidBy: preset?.askPaidBy === true,
    included: plan?.includedMonthlyUSD !== undefined ? usd(plan.includedMonthlyUSD) : '',
    paidBy: plan?.paidBy ?? 'me',
    since: plan && since ? cliPlanDayText(since, today) : '',
    covered: coveredEarlier ? CLI_PLAN_TEXT.coveredFrom(cliPlanDayText(coveredEarlier, today)) : '',
    ...(offer ? { offer } : {}),
    renewDay: renewDay !== undefined ? String(renewDay) : '',
    endsOn: dayText(plan?.endsOn),
    resumesOn: dayText(plan?.resumesOn),
    ending: !!plan?.endsOn,
    renews: renewsOf(plan),
    canEnd: renewsOf(plan),
    note: noteOf(plan, since, renewDay, today, !!offer && uncovered?.beforeDay === since),
    provider: {
      name: USAGE_CLI_PROVIDERS[cli] ?? USAGE_CLI_LABELS[cli] ?? cli,
      state,
      text: CLI_PLAN_PROVIDER_TEXT[state]({
        label: preset?.label,
        metered: plan?.billing === 'metered',
        set: !!plan,
      }),
      canPull: state === 'pulled',
    },
  }
}

/** What {@link cliPlanSinceOf} reads of a usage view's plan. */
type PlanPeriodStart = Pick<UsageViewPlan, 'credentialId' | 'activeFrom'> & { activeTo?: string }

/** What {@link cliPlanUsedThisMonth} reads of a usage view's plan: a plan that ended has an `activeTo`. */
type PlanPeriodUse = Pick<UsageViewPlan, 'credentialId' | 'includedUsedThisMonthMicroUSD'> & {
  activeTo?: string
}

/**
 * The list value a sign-in's plan was used for this month, from a usage
 * view's plans: the period in force today — open, or ending after today — as
 * a plan changed within the range has an entry per period. Unknown without
 * the view or a period in force.
 */
export function cliPlanUsedThisMonth(
  plans: readonly PlanPeriodUse[] | undefined,
  credentialId: string,
  today: string = new Date().toISOString().slice(0, 10),
): number | undefined {
  return plans?.find(
    (p) => p.credentialId === credentialId && (p.activeTo === undefined || p.activeTo > today),
  )?.includedUsedThisMonthMicroUSD
}
