import type { ProcessParkAction, ProcessParkChoice, ProcessTurnLimit } from 'thefactory-tools/types'

/** One answer a stop offers the person: one of its choices, and what it sends when the manager wrote it. */
export interface ParkAnswerView {
  key: string
  choice: ProcessParkAction
  label: string
  /** What happens, in a line. */
  does: string
  /** Why, or why not, in the manager's words. */
  why?: string
  /** The words it sends with the choice, as the manager wrote them. */
  note?: string
  /** Whom the words go to — the caption above them. */
  noteLabel?: string
  /** The answer can go with a note the person adds: the caption of its field. */
  optionalNote?: string
  /** A manager's raise of the turn limit: the limit it sends. */
  turnLimit?: ProcessTurnLimit
  /** The manager's pick — tagged wherever it sits, held included. */
  pick: boolean
  /** Overseer's own top-ranked answer when the manager picked none of the answers: a suggestion, tagged apart. */
  suggested?: true
  /** An ending answer asks first: what the question says, and its button. */
  confirm?: { text: string; label: string }
  /** The stop's own offer behind it — a retry's offer, a proof change's plan. */
  offer: ProcessParkChoice
  /** Shown but not sendable for now; never the one in front. */
  held?: true
  /** Why it is held and when it comes back, in a line. */
  heldReason?: string
}

/** The answers held for now, by their choice: why each is held. */
export type ParkAnswerHolds = Partial<Record<ProcessParkAction, string>>

/**
 * A stop's answers as the "Needs you" card lays them out: the one in front,
 * the other answers one click away, and the quiet ones (accept, stop, reject)
 * as links. `fromManager` when the manager wrote them.
 */
export interface ParkAnswersView {
  lead: ParkAnswerView | undefined
  others: ParkAnswerView[]
  minor: ParkAnswerView[]
  fromManager: boolean
  /** The manager's pick in its own words, when no answer carries it: one line above the answers. */
  managerPick?: string
}
