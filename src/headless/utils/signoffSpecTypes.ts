import type { AcceptanceOutsideLine } from 'thefactory-tools/types'

import type { ProcessStatusTone } from './processView'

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

/** A story's features: what was asked, and the follow-ups a review filed onto it. */
export type SignoffFeatureScope<T> = {
  asked: T[]
  followUps: T[]
}

/** One follow-up a review filed onto the story, as the follow-ups list shows it. */
export type SignoffFollowUpRow = {
  key: string
  /** The follow-up's `story.feature` reference — its chip. */
  dependency: string
  /** The file it was filed for; absent for findings naming none. */
  file: string | undefined
  /** Its first finding's title, else its description's first line. */
  finding: string | undefined
  status: { label: string; tone: ProcessStatusTone }
}

/** The follow-ups a review filed onto the story: one line, opening to the list. */
export type SignoffFollowUpsView = {
  summary: string
  rows: SignoffFollowUpRow[]
}
