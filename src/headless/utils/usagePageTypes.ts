import type { UsageRange, UsageUnpricedReason } from 'thefactory-tools/types'

/** Which scope the person picked on Settings › Usage. */
export type UsageScopeChoice = 'all' | 'project' | 'group'

/** What the one table of Settings › Usage is split by. */
export type UsageBreakdownBy = 'kind' | 'project' | 'model' | 'time'

/** The project and group a scope choice can stand for: the active ones, when there are. */
export interface UsageScopeTargets {
  project?: { id: string; title: string }
  group?: { id: string; title: string }
}

/** One option of a switch on the page. */
export interface UsageSwitchOption<T extends string> {
  value: T
  label: string
  disabled?: boolean
}

/** One figure tile: its label, its worded value, and the line under it. */
export interface UsageTile {
  key: 'spent' | 'billed' | 'plans' | 'included' | 'calls'
  label: string
  value: string
  sub: string
}

/** A plan in the chip row. `tone` colours its dot. */
export interface UsagePlanChip {
  key: string
  text: string
  tone: 'set-by-you' | 'from-provider'
}

/** One reason some calls have no price, worded with its count. */
export interface UsageUnpricedReasonLine {
  reason: UsageUnpricedReason
  text: string
}

/** Why some calls have no price, in plain words. */
export interface UsageUnpricedView {
  calls: number
  /** `14 calls`, `1 call`, `none`. */
  count: string
  /** One line per reason with calls, most first. */
  reasons: UsageUnpricedReasonLine[]
}

/** One worded row of the breakdown table. */
export interface UsageTableRowView {
  key: string
  name: string
  billed: string
  included: string
  calls: string
  /** 0–100, for its bar: the row's part of the table, or over time its part of the busiest bucket. */
  share: number
  /** What a provider billed past Overseer's own calls: drawn muted. */
  outside?: boolean
}

/** The breakdown table, by one split. */
export interface UsageTableView {
  by: UsageBreakdownBy
  firstColumn: string
  /** The bar column's title: `Share` of the whole, or `vs busiest` over time. */
  shareColumn: string
  rows: UsageTableRowView[]
}

/** Settings › Usage, every figure worded: web and native only lay it out. */
export interface UsagePageView {
  tiles: UsageTile[]
  plans: UsagePlanChip[]
  unpriced: UsageUnpricedView
  table: UsageTableView
  /** No call in the range at all. */
  empty: boolean
}

/** What the page names projects by, keyed by project id. */
export type UsageProjectTitles = Readonly<Record<string, string>>

/** The range and its plain name, for the switch and the spinner. */
export interface UsageRangeOption {
  value: UsageRange
  label: string
}
