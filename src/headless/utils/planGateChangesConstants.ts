import type { PlanGateItemSign } from './planGateChangesTypes'
import type { ProcessStatusTone } from './processView'

/** The plan gate's words for what a plan drafts, field by field. */
export const PLAN_GATE_CHANGES_COPY = {
  nothing: 'The plan changes nothing.',
  noFeatureChanges: 'No feature changes.',
  formatting: 'Formatting only',
  reworded: 'Reworded',
  notes: 'Notes',
  was: 'Was',
  now: 'Now',
  more: 'Show more',
  less: 'Show less',
} as const

/** How many lines of a drafted text show until Show more. */
export const PLAN_GATE_CLAMP_LINES = 3

/** How many characters count as one line when a text is clamped. */
export const PLAN_GATE_CLAMP_LINE_CHARS = 90

/** The note on a text the plan makes longer or shorter, by its change in words. */
export const PLAN_GATE_WORDS_NOTE = (delta: number): string =>
  delta > 0 ? `+${delta} words` : `−${-delta} words`

/** The sign each item of a list field is drawn with: nothing on what the plan keeps. */
export const PLAN_GATE_ITEM_SIGNS: Record<PlanGateItemSign, string> = {
  added: '+',
  removed: '−',
  kept: '',
}

/** The status tone each item sign is drawn in, on every client. */
export const PLAN_GATE_ITEM_TONES: Record<PlanGateItemSign, ProcessStatusTone> = {
  added: 'done',
  removed: 'stuck',
  kept: 'empty',
}
