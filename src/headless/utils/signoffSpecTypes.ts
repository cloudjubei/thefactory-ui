import type { AcceptanceOutsideLine } from 'thefactory-tools/types'

/** One feature's acceptance criteria, as the story spec card groups them under its chip. */
export type SignoffSpecCriteriaGroup = {
  key: string
  /** The feature's `story.feature` reference — its chip. */
  dependency: string
  title: string
  criteria: string[]
  /** What the run moved out of it into follow-ups, one line each. */
  moved?: string[]
  /** Its points another project owns, to be warned of. */
  outside?: AcceptanceOutsideLine[]
}
