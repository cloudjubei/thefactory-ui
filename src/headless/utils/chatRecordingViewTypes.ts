import type { RecordingStreamName } from 'thefactory-tools/types'

/** One stream of a recording in the composer, with its tick into the message. */
export type RecordingTickRow = {
  stream: RecordingStreamName
  /** `Console`, `Page changes`. */
  name: string
  ticked: boolean
  /** Not changeable: a clip's video always goes in the message. */
  fixed: boolean
  /** The tick's name for assistive tech: `Console in the message`. */
  label: string
}

/** A project the composer's Project control offers; `id` is empty for none (Overseer itself). */
export type EvidenceProjectOption = { id: string; title: string }
