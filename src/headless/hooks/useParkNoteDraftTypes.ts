import type { ProofKind } from 'thefactory-tools/types'

/** What a note composer starts with, when it does not start empty. */
export type ParkNoteStart = {
  /** What the field starts with — a drafted message to edit. */
  initialDraft?: string | undefined
  /** The proof switched on. */
  proofPreset?: readonly ProofKind[] | undefined
  /** The files handed over. */
  initialFiles?: readonly string[] | undefined
}

/** A note as it is written: its words, the proof it asks for and the files that go with it. */
export type ParkNoteDraft = { draft: string; proof: readonly ProofKind[]; files: readonly string[] }
