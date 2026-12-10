import type { ProofKind, ProofKindStatus } from 'thefactory-tools/types'

import type { StoryStepTone } from './storySignoffTypes'
import type { ParkNoteLimit } from './processParkNoteTypes'

/** What a person picks when changing what proves a feature at a stop, before sending it. */
export interface ProofChangeDraft {
  kinds: ProofKind[]
  /** Also write it onto the feature, so later runs start from it. */
  save: boolean
  /** Why, in their words. */
  note: string
}

/** One kind of proof as the change offers it. */
export interface ProofChangeKindView {
  kind: ProofKind
  label: string
  /** What it asks for, in one plain line. */
  meaning: string
  checked: boolean
  /** How it stood when the step stopped, for a kind the feature needed. */
  standing?: { status: ProofKindStatus; word: string; tone: StoryStepTone; detail: string }
  /** Why the run cannot produce it here. */
  unavailable?: string
  /**
   * Why it stays picked: the screens or video of a change that shows on screen, when no other
   * kind that shows it is picked — one of them always stays.
   */
  kept?: string
  /** It can be unpicked while another kind that shows the change on screen stays picked, said in one line. */
  canGo?: string
  /**
   * It cannot be changed: the run cannot produce it and the feature did not already need it, or
   * it is `kept` and picked — a kept kind a draft dropped can be picked again, never unpicked.
   */
  disabled: boolean
}

/** A change of what proves the work, as the stop's editor shows it. */
export interface ProofChangeView {
  /** The feature it changes; absent on a story's fix, whose change request it changes. */
  featureId?: string
  kinds: ProofChangeKindView[]
  /** The line under the heading: for this run only, and whether it can be saved. */
  hint: string
  /** It can be saved onto the feature: the run works one. */
  canSave: boolean
  save: boolean
  note: string
  /** How the note stands against the shared note cap: past it, it cannot be sent. */
  noteLimit: ParkNoteLimit
  /** Why it cannot be sent as it stands. */
  problem?: string
  canSend: boolean
}

/**
 * How the editor shows kinds it holds picked: switched off with why beneath (`reason`, the
 * pick), left out with a note under the heading (`hidden`), or ticked with a chip whose hover
 * says why (`lock`). The other two stay for the design view.
 */
export type ProofChangeKeptLook = 'reason' | 'hidden' | 'lock'
