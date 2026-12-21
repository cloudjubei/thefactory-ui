/**
 * A CLI sign-in's plan, worded once for web and native: the Plan select's
 * presets, the plan chip and this month's use, the fields a company plan asks
 * for, and whether its provider's usage can be read. Pure.
 */

import type { CliPlan, CliPlanPaidBy, CliPlanPreset, UsageViewPlan } from 'thefactory-tools/types'
import { CLI_PLAN_PRESETS } from 'thefactory-tools/constants'

import { CLI_PLAN_NOT_SET, CLI_PLAN_PROVIDER_TEXT, CLI_PLAN_TEXT } from './cliPlanConstants'
import type {
  CliPlanPresetOption,
  CliPlanProviderUsageState,
  CliPlanView,
  CliPlanViewInput,
} from './cliPlanTypes'
import { usageMoney } from './usagePage'
import { USAGE_CLI_LABELS, USAGE_CLI_PROVIDERS } from './usagePageConstants'

const MICRO_USD_PER_USD = 1_000_000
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
  }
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

function chipOf(cli: string, plan: CliPlan | undefined): string {
  if (!plan) return CLI_PLAN_TEXT.noPlan
  const label = presetOf(cli, plan.presetId)?.label ?? CLI_PLAN_TEXT.plan
  const detail =
    plan.includedMonthlyUSD !== undefined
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

/** A sign-in's plan row, worded. */
export function cliPlanView({
  cli,
  plan,
  usedThisMonthMicroUSD,
  pulled = false,
}: CliPlanViewInput): CliPlanView {
  const preset = presetOf(cli, plan?.presetId)
  const state = providerState(plan, pulled)
  return {
    chip: chipOf(cli, plan),
    used: usedOf(plan, usedThisMonthMicroUSD),
    options: cliPlanPresetOptions(cli),
    presetId: plan?.presetId ?? CLI_PLAN_NOT_SET,
    askIncluded: preset?.askIncluded === true,
    askPaidBy: preset?.askPaidBy === true,
    included: plan?.includedMonthlyUSD !== undefined ? usd(plan.includedMonthlyUSD) : '',
    paidBy: plan?.paidBy ?? 'me',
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

/** What {@link cliPlanUsedThisMonth} reads of a usage view's plan: a plan that ended has an `activeTo`. */
type PlanPeriodUse = Pick<UsageViewPlan, 'credentialId' | 'includedUsedThisMonthMicroUSD'> & {
  activeTo?: string
}

/**
 * The list value a sign-in's plan was used for this calendar month, from a
 * usage view's plans: its open period's, as a plan changed within the range
 * has an entry per period. Unknown without the view or an open period.
 */
export function cliPlanUsedThisMonth(
  plans: readonly PlanPeriodUse[] | undefined,
  credentialId: string,
): number | undefined {
  return plans?.find((p) => p.credentialId === credentialId && p.activeTo === undefined)
    ?.includedUsedThisMonthMicroUSD
}
