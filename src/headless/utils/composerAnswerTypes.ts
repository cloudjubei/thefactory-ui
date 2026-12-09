import type { ChatRecordingRef } from 'thefactory-tools/types'

/** What a message the person sends from the composer becomes. */
export type ComposerMessageRoute<G> =
  | { kind: 'send' }
  | { kind: 'decision-note'; grant: G }
  | { kind: 'run-gate-note'; runId: string }

/** The composer's text, files and recordings, as sent with a message or as they stand now. */
export type ComposerDraftPart = {
  text: string
  attachments: readonly string[]
  recordings?: readonly ChatRecordingRef[] | undefined
}

/** What a refused answer gives back to the composer; `recordings` only when there are some. */
export type ComposerHandBack = {
  text: string
  attachments: string[]
  recordings?: ChatRecordingRef[]
}
