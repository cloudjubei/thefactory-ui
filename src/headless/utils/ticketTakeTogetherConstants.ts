/** How many reference tickets the field suggests at once. */
export const TAKE_TOGETHER_SUGGESTIONS = 5

/** The words of taking tickets together. */
export const TAKE_TOGETHER_TEXT = {
  picked: (count: number) => `${count} picked`,
  pickOneMore: 'Pick more to take them together.',
  bar: 'Picked tickets',
  takeOne: 'Take',
  take: 'Take together',
  taking: 'Starting…',
  clear: 'Clear',
  pick: (key: string) => `Pick ${key}`,
  unpick: (key: string) => `Unpick ${key}`,
  references: 'Reference tickets',
  referencesHint: 'Keys, e.g. 4624',
  removeReference: (key: string) => `Remove ${key}`,
  referencesNote: 'Read for the plan only. Never linked or moved.',
  failed: 'The tickets could not be taken.',
} as const
