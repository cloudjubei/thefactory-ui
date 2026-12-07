/** What a point of a feature's acceptance another project owns is labelled with: who it belongs to. */
export const ACCEPTANCE_OUTSIDE_BELONGS_TO = (projects: string): string => `Belongs to ${projects}`

/** Why such a point is a warning: this feature's run cannot prove it. */
export const ACCEPTANCE_OUTSIDE_HINT = 'That project’s story proves it, not this feature.'
