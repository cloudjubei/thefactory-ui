/** What a card says of words that were not sent, above them. */
export const STOP_DRAFT_COPY = {
  changed: 'The stop changed, so your words were not sent:',
  changedFrom: (feature: string) =>
    `The stop changed, so your words for “${feature}” were not sent:`,
  refused: 'Your words were not sent:',
  refusedFrom: (feature: string) => `Your words for “${feature}” were not sent:`,
  nothingSent: 'The stop changed, so nothing was sent.',
} as const

/** The forms whose answer can be refused after they closed, by the name they come back under. */
export const STOP_FORM = {
  note: 'note',
  proofChange: 'proof-change',
  featureSplit: 'feature-split',
  integration: 'integration',
} as const
