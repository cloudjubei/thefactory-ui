import type { CliPlan, CliPlanPaidBy } from 'thefactory-tools/types'

/** Whether a sign-in's use can be read from its provider: read, never offered, or nothing there to read. */
export type CliPlanProviderUsageState = 'pulled' | 'not-offered' | 'nothing-to-pull'

/** One choice of the Plan select. `''` is no plan set. */
export interface CliPlanPresetOption {
  value: string
  label: string
}

/** A day field of the plan panel. */
export type CliPlanField = 'since' | 'renewDay' | 'endsOn' | 'resumesOn'

/** What a typed plan day is judged against: today, and since when the plan holds none. */
export interface CliPlanFieldContext {
  today: string
  since?: string
}

/** A sign-in's runs no plan covers, as Usage counts them. */
export interface CliPlanUncovered {
  calls: number
  /** `YYYY-MM-DD`: the sign-in's first use. */
  firstDay: string
  /** `YYYY-MM-DD`: the start of its earliest plan period; absent when it never had a plan. */
  beforeDay?: string
}

/** The offer to count a sign-in's runs from before its earliest plan: from the sign-in's first use. */
export interface CliPlanSinceOffer {
  text: string
  button: string
  /** `YYYY-MM-DD`: the day the button moves the earliest plan period's start back to. */
  coverFrom: string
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
  /** The since field's text, `24 Sep`; empty with no plan. */
  since: string
  /** Under the since field: from when earlier runs count under this plan, once covered; empty otherwise. */
  covered: string
  offer?: CliPlanSinceOffer
  /** The renewal day field's text: the set day, else since's day; empty with no plan. */
  renewDay: string
  endsOn: string
  resumesOn: string
  /** The plan has an end: Ends on and Resumes on show, Pause or end… does not. */
  ending: boolean
  /** The plan bills every month, so the renewal day shows: not one billed per token, nor a free one. */
  renews: boolean
  /** The plan renews, so it can be paused or ended. */
  canEnd: boolean
  /** The line under the fields: what the renewals charge, or when it ends or resumes. */
  note: string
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
  /** `YYYY-MM-DD`: the day the plan began, when known. */
  since?: string
  /** `YYYY-MM-DD`, UTC: defaults to the clock's. */
  today?: string
  /** The sign-in's runs no plan covers, its first use, and when its earliest plan began. */
  uncovered?: CliPlanUncovered
}
