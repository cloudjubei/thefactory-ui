import type { ParkAnswerHolds } from './processParkAnswersTypes'
import type { ProcessStatusTone } from './processView'

/** What a row's button does: open the filed file, or ask the run to capture the missing one again. */
export type SignOffEvidenceRowAction =
  | { kind: 'open'; label: string; evidenceId: string }
  | { kind: 'capture'; label: string; note: string }

/** One promised item as the Evidence section lists it. */
export interface SignOffEvidenceRowView {
  key: string
  title: string
  /** What its thumbnail says: the kind of file, or a dash while it is missing. */
  thumb: string
  /** Its kind, size and device, or that it was not filed. */
  detail: string
  state: { label: string; tone: ProcessStatusTone }
  action: SignOffEvidenceRowAction
}

/** A run's Evidence section on its sign-off. */
export interface SignOffEvidenceSectionView {
  heading: string
  /** `3 of 4 filed`. */
  count: string
  revealLabel: string
  rows: SignOffEvidenceRowView[]
  /** What is missing, and what that does to Approve. */
  warning?: string
  /** Approve held while an item is missing and the setting says it blocks. */
  holds: ParkAnswerHolds
}
