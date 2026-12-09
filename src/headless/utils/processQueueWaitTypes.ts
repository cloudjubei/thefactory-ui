/** A step waiting its turn, as it is told: what it waits in, its place, and how long. */
export type ProcessQueueWaitView = {
  /** "Waiting for a slot" for the machine's line; the host's reason itself for any other wait. */
  headline: string
  /** "next in line", "3rd in line"; unset when no place was told. */
  place: string | undefined
  /** The host's reason, when the headline does not say it already. */
  detail: string | undefined
  /** Who holds the project's turn it waits for, and for how long; unset when none was told. */
  holder: string | undefined
  /** How long it has waited so far, e.g. "4m 12s". */
  waited: string
}
