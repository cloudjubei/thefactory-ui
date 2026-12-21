import type { CliPlan, CliPlanPaidBy } from 'thefactory-tools/types'

/** Whether a sign-in's use can be read from its provider: read, never offered, or nothing there to read. */
export type CliPlanProviderUsageState = 'pulled' | 'not-offered' | 'nothing-to-pull'

/** One choice of the Plan select. `''` is no plan set. */
export interface CliPlanPresetOption {
  value: string
  label: string
}

/** What a sign-in's plan row shows, every line worded: web and native only lay it out. */
export interface CliPlanView {
  /** The plan chip beside the sign-in's name. */
  chip: string
  /** This month's use, or empty when there is none to say. */
  used: string
  options: CliPlanPresetOption[]
  /** The Plan select's value; `''` with no plan set. */
  presetId: string
  /** The preset leaves the included spend to the person: show its field. */
  askIncluded: boolean
  /** The preset may be paid by the person or their company: show Paid by. */
  askPaidBy: boolean
  /** The included spend field's text, `$200`, or empty. */
  included: string
  paidBy: CliPlanPaidBy
  provider: {
    name: string
    state: CliPlanProviderUsageState
    text: string
    canPull: boolean
  }
}

/** What a sign-in's plan row is drawn from. */
export interface CliPlanViewInput {
  cli: string
  plan?: CliPlan
  /** The list value of the sign-in's plan calls this calendar month, when known. */
  usedThisMonthMicroUSD?: number
  /** The provider's usage was read for it. */
  pulled?: boolean
}
