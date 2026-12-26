import type { ProcessParkAction, ProcessParkChoice, ProcessTurnLimit } from 'thefactory-tools/types'

import type { ParkNoteReach } from './processAnswerNoteTypes'

/** What a stop's choice needs to be laid out as an answer: a run's stop's, or a group run's. */
export type ParkAnswerOffer = {
  choice: string
  label: string
  detail: string
  detailWithNote?: string
  recovery?: { id: string }
}

/** One answer a stop offers the person: one of its choices, and what it sends when the manager wrote it. */
export interface ParkAnswerView<O extends ParkAnswerOffer = ProcessParkChoice> {
  key: string
  choice: O['choice']
  label: string
  /** What the stop itself calls it, when the manager named it in its own words. */
  stopLabel?: string
  /** Beside an answer of the same name that carries a note: says this one goes without it. */
  withoutNote?: string
  /** What happens, in a line. */
  does: string
  /** Why, or why not, in the manager's words. */
  why?: string
  /** The words it sends with the choice, as the manager wrote them. */
  note?: string
  /** Whom the words go to — the caption above them. */
  noteLabel?: string
  /** It goes at once, with a note composer a press away beside it: where that note goes. */
  addsNote?: ParkNoteReach
  /** The answer can go with a note the person adds in its place: the caption of its field. */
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
  offer: O
  /** The one the card puts forward, as its main button. */
  leads?: true
  /** Shown but not sendable for now; never the one that leads. */
  held?: true
  /** Why it is held and when it comes back, in a line. */
  heldReason?: string
}

/** The answers held for now, by their choice: why each is held. */
export type ParkAnswerHolds = Partial<Record<ProcessParkAction, string>>

/**
 * A stop's answers as the "Needs you" card lays them out: a button each, the
 * manager's pick first and one that `leads`; and the endings (stop, reject,
 * close unmerged) as quiet links. `fromManager` when the manager wrote them.
 */
export interface ParkAnswersView<O extends ParkAnswerOffer = ProcessParkChoice> {
  answers: ParkAnswerView<O>[]
  minor: ParkAnswerView<O>[]
  fromManager: boolean
  /** The manager's pick in its own words, when no answer carries it: one line above the answers. */
  managerPick?: string
}

/** What an opened answer shows in place: the words it carries, those words being edited, or a note being added. */
export type ParkAnswerOpened = 'words' | 'edit' | 'add'

/** The answer that is open in place, and the words in its field. */
export type ParkAnswerOpenedAt = {
  key: string
  as: ParkAnswerOpened
  draft: string
  /** The offered choice it is on, to find it by once the manager's answers change its key. */
  on?: string
}

/** An answer sent on to its next question, by its key, and the words it went with. */
export type ParkAnswerKept = { key: string; note?: string }
