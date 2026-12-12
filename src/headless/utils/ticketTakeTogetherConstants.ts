/** How many reference tickets the field suggests at once. */
export const TAKE_TOGETHER_SUGGESTIONS = 5

/** The words of taking tickets together. */
export const TAKE_TOGETHER_TEXT = {
  picked: (count: number) => `${count} picked`,
  pickOneMore: 'Pick one more to take them together.',
  take: 'Take together',
  taking: 'Starting…',
  clear: 'Clear',
  pick: (key: string) => `Pick ${key} to take together`,
  unpick: (key: string) => `Unpick ${key}`,
  references: 'Reference tickets',
  referencesHint: 'Keys, e.g. 4624',
  referencesNote: 'Read for the plan only. Never linked or moved.',
  failed: 'The tickets could not be taken.',
} as const
