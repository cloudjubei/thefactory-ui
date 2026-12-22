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
  since: 'On this plan since',
  sinceRefused: 'Not a day up to today, e.g. 24 Sep',
  offer: (calls: string, one: boolean, since: string, first: string, earlierPlan: boolean) =>
    `${calls} ${one ? 'run' : 'runs'} on this sign-in before ${since}${earlierPlan ? ', when its first plan began,' : ''} ${one ? 'has' : 'have'} no plan, back to its first use on ${first}.`,
  countFrom: (day: string) => `Count them from ${day}`,
  coveredFrom: (day: string) => `Runs from ${day}, before this plan began, count under it too.`,
  orPickBelow: 'or pick the date below',
  renewsOn: 'Renews on day',
  renewRefused: 'A day from 1 to 31',
  pauseOrEnd: 'Pause or end…',
  endsOn: 'Ends on',
  endsRefused: 'A day after the plan began',
  resumesOn: 'Resumes on',
  resumesRefused: 'A day after it ends',
  notPlanned: 'not planned',
  ends: (day: string) => `ends ${day}`,
  pausedUntil: (day: string) => `paused until ${day}`,
  sinceWasPicked: 'Since was set to the day the plan was picked.',
  chargedNote: (fee: string, nth: string, first?: { paid: string; since: string }) =>
    `Charged ${fee} on the ${nth} for the month ahead${first ? `; the ${first.paid} charge covers ${first.since}` : ''}.`,
  renewsNote: (nth: string) => `Renews on the ${nth}.`,
  includedFrom: (day: string) => `Runs from ${day} count as included.`,
  endingNote: (last: string, ends: string) =>
    `Last renewal ${last}. Runs after ${ends} have no plan.`,
  pausedNote: (skipped: string, next: string) => `No renewal on ${skipped}; next one on ${next}.`,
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
