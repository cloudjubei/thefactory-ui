import type { Status } from 'thefactory-tools/types'

/** The story spec card's checklist chip, which opens every feature's acceptance criteria. */
export const SIGNOFF_SPEC_CRITERIA_CHIP = 'Acceptance criteria'

/** What each feature's criteria are headed beside its chip. */
export const SIGNOFF_SPEC_CRITERIA_CAPTION = 'acceptance'

/** How many lines the story's description shows before it is clamped. */
export const SIGNOFF_SPEC_DESCRIPTION_LINES = 3

export const SIGNOFF_SPEC_DESCRIPTION_TOGGLE = {
  more: 'Show the whole description',
  less: 'Show less',
} as const

/** What a run moved out of a feature into a follow-up, as the spec card says it under the feature. */
export const SIGNOFF_SPEC_MOVED = (title: string, points: readonly string[]): string =>
  `Moved to “${title}”: ${points.join('; ')}`

/** How a review's follow-up title names its file: `<review> follow-ups[ declined][: <file>]`. */
export const SIGNOFF_FOLLOW_UP_TITLE = /^.+? follow-ups(?: declined)?(?:: (.+))?$/

/** The statuses a follow-up is settled in, left out of the line's counts. */
export const SIGNOFF_FOLLOW_UPS_SETTLED: readonly Status[] = ['done', 'moved']

/** The follow-ups line under the acceptance criteria: how many a review filed, then how many stand in each open status. */
export const SIGNOFF_FOLLOW_UPS_LINE = {
  filed: (n: number): string => `${n} review follow-up${n === 1 ? '' : 's'} filed`,
  inStatus: (n: number, status: string): string => `${n} ${status.toLowerCase()}`,
  separator: ' · ',
} as const
