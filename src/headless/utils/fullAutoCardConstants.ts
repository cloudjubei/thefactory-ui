import type { ProcessFullAutoStopKind } from 'thefactory-tools/types'

/** The words around full auto's cards. */
export const FULL_AUTO_COPY = {
  heading: 'Full auto',
  answered: 'Full auto',
  escalated: 'Needs you',
  checks: 'Checks',
  read: 'Read',
  filed: 'Filed',
  undo: 'Undo',
  undone: 'Undone',
  undoneDetail: 'It won’t give this answer here again. What already ran stays.',
  undoFailed: 'The answer could not be undone.',
  clear: 'clear',
  firedWord: 'fired',
  judged: 'judged',
  none: 'Nothing full auto did yet.',
  section: 'Full-auto answers',
  triggerTitle: 'Full auto handed this to you on this trigger',
} as const

/** A stop's kind as a full-auto card names it. */
export const FULL_AUTO_STOP_LABELS: Readonly<Record<ProcessFullAutoStopKind, string>> = {
  'plan-gate': 'Plan gate',
  'sign-off': 'Sign-off',
  checks: 'Checks',
  'unchanged-fix': 'Unchanged fix',
  'agent-lost': 'Agent lost',
  blocker: 'Blocker',
  permission: 'Permission',
  'turn-limit': 'Turn limit',
  other: 'Stop',
}

/** The tag a check shows, T1 to T6, by its place in the trigger order. */
export const FULL_AUTO_TRIGGER_TAG = (index: number): string => `T${index + 1}`
