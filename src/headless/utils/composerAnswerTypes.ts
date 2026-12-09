/** What a message the person sends from the composer becomes. */
export type ComposerMessageRoute<G> =
  | { kind: 'send' }
  | { kind: 'decision-note'; grant: G }
  | { kind: 'run-gate-note'; runId: string }

/** The composer's text and files, as sent with a message or as they stand now. */
export type ComposerDraftPart = { text: string; attachments: readonly string[] }
