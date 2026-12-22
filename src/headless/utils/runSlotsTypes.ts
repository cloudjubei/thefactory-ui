/** The count on the chip, and this run's place only while the scheduler lists it. */
export type RunSlotsChipView = {
  /** `working/cap`, unclamped when working exceeds the cap. */
  count: string
  /** This run's place, already labelled as planning when that is the line it is in. */
  place?: string
  /** The place is a planning wait, not a run-slot wait. */
  planning: boolean
  /** What the chip shows: the count, and the place when there is one. */
  label: string
}

/** One run waiting, in scheduler order. */
export type RunSlotsRowView = {
  runId: string
  place: string
  title: string
  /** The project id, or the group. */
  where: string
  highlighted: boolean
}

/** The two waiting lines. Empty when a snapshot has neither. */
export type RunSlotsPanelView = {
  waiting: readonly RunSlotsRowView[]
  planning: readonly RunSlotsRowView[]
  empty: boolean
}

/** What the chip says when there is no count yet. */
export type RunSlotsChipText = {
  /** Visible label. A count only once a snapshot exists. */
  text: string
  /** Accessible name. */
  name: string
}
