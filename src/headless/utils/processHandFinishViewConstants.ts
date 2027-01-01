/** The words of the "Finished it myself" offer at a stop. */
export const PROCESS_HAND_FINISH_COPY = {
  label: 'Finished it myself',
  detail: 'You did this step yourself: the run moves on from a later step.',
  commit: 'Commit',
  commitHint: 'Where the finished work is, on the work branch.',
  moveOnTo: 'Move on to',
  wholeRun: 'Whole run',
  note: 'What you did',
  optional: 'Optional',
  send: 'Move on',
  cancel: 'Cancel',
  confirmLabel: 'Skip ahead',
  refused: 'The run could not move on.',
  badCommit: 'Give the commit as its hash (at least 7 characters).',
  confirm: (step: string, commit: string, target: string, skipped: number): string =>
    `Mark “${step}” done at ${commit.slice(0, 7)} and move on to “${target}”?` +
    (skipped > 0
      ? ` ${skipped === 1 ? 'The step' : `The ${skipped} steps`} in between ${skipped === 1 ? 'is' : 'are'} skipped.`
      : ''),
} as const

/** What marks a whole-run step's value in the "Move on to" list, apart from this run's step of the same id. */
export const PROCESS_HAND_FINISH_WHOLE_PREFIX = 'whole-run:'
