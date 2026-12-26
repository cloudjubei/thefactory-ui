import type { ProcessParkChoice } from 'thefactory-tools/types'

import type {
  ParkAnswerOffer,
  ParkAnswerOpened,
  ParkAnswerView,
} from '../utils/processParkAnswersTypes'
import type { ParkNoteLimit } from '../utils/processParkNoteTypes'

/** One answer's row, as both platforms draw and press it. */
export type ParkAnswerRow<O extends ParkAnswerOffer = ProcessParkChoice> = {
  answer: ParkAnswerView<O>
  opened?: ParkAnswerOpened
  /** The words in its field, while they are edited or added. */
  draft: string
  setDraft: (text: string) => void
  /** What it does, for the words it would go with. */
  does: string
  /** How those words stand against the note cap. */
  limit: ParkNoteLimit
  /** Its button takes no press now. */
  disabled: boolean
  /** It is the answer on its way. */
  pending: boolean
  /** Its button: sends it, or opens the words it carries. */
  press: () => void
  /** Send, under the words it carries. */
  send: () => void
  /** Edit first, and back. */
  toggleEdit: () => void
  /** Add a note, and back. */
  toggleAdd: () => void
}

/** A stop's answers with what is open on them. */
export type UseParkAnswers<O extends ParkAnswerOffer = ProcessParkChoice> = {
  rows: ParkAnswerRow<O>[]
  /** An ending that was pressed and asks first. */
  confirming: ParkAnswerView<O> | undefined
  cancelConfirm: () => void
  confirm: () => void
  /** A quiet link: asks first where the answer does, else sends it. */
  pressMinor: (answer: ParkAnswerView<O>) => void
  minorDisabled: (answer: ParkAnswerView<O>) => boolean
}
