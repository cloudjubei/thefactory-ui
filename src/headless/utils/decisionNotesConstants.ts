/** The agent tool that proposes saving what the person decided as a group decision note. */
export const PROPOSE_DECISION_NOTE_TOOL = 'proposeDecisionNote'

/** How a decision note reads in the notes list and its form. */
export const DECISION_NOTE_COPY = {
  replaces: 'Replaces',
  replacesHint: 'Notes or files this decision overrides: & a note, @ a file.',
  replacesPlaceholder: '& a note, @ a file',
  replacesCount: (n: number) => `Replaces ${n}`,
  replacesOnlyRefs: 'Only & notes and @ files.',
  noSuchNote: (typed: string) => `No note ${typed}.`,
} as const

/** The card a proposed decision note asks on. */
export const DECISION_NOTE_ASK = {
  ask: 'The agent wants to save a decision',
  tag: 'Group notes',
  untitled: 'Decision',
  consequence: 'Agents follow it over what it replaces. You can edit or remove it in Notes.',
  verb: 'Save decision',
  replaces: 'Replaces',
  noneKept: 'Replaces nothing.',
} as const
