import type { CliPlanPaidBy } from 'thefactory-tools/types'

import type { CliPlanProviderUsageState } from './cliPlanTypes'

export const CLI_PLAN_NOT_SET = ''

export const CLI_PLAN_PAID_BY_OPTIONS: ReadonlyArray<{ value: CliPlanPaidBy; label: string }> = [
  { value: 'company', label: 'Company' },
  { value: 'me', label: 'Me' },
]

export const CLI_PLAN_TEXT = {
  plan: 'Plan',
  notSet: 'Not set',
  noPlan: 'No plan set',
  includedSpend: 'Included spend a month',
  paidBy: 'Paid by',
  perToken: 'per token',
  perTokenOption: (label: string) => `${label} (per token)`,
  aMonth: (fee: string) => `${fee} a month`,
  included: (limit: string) => `${limit} included`,
  includedUsed: (used: string, limit: string) => `${used} of ${limit} included used`,
  usedThisMonth: (amount: string) => `This month ≈ ${amount} at list price`,
  usageFrom: (provider: string) => `Usage from ${provider}`,
  pullNow: 'Pull now',
  saveFailed: 'Could not save the plan',
  notAnAmount: 'Not an amount, e.g. $200',
} as const

export const CLI_PLAN_PROVIDER_TEXT: Record<
  CliPlanProviderUsageState,
  (plan: { label?: string; metered: boolean; set: boolean }) => string
> = {
  pulled: () => 'Pulled with the team’s admin key: included spend used, and any overage.',
  'not-offered': () => 'No usage API for this plan: counted from Overseer’s own calls.',
  'nothing-to-pull': ({ label, metered, set }) =>
    !set
      ? 'Nothing to pull: no plan set.'
      : metered
        ? 'Nothing to pull: billed per token, counted from each call.'
        : `Nothing to pull on ${label}.`,
}
