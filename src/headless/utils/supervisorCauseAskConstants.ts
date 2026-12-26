/** How long an answer for a cause shows as given before it is sent: Undo takes it back meanwhile. */
export const SUPERVISOR_CAUSE_UNDO_MS = 6000

/** The answers given on the run's page, which the host opens instead of sending them. */
export const SUPERVISOR_ANSWERS_ON_THE_RUN: readonly string[] = ['delegate']

/** The choice that waits for the manager's look instead of answering. */
export const SUPERVISOR_CAUSE_WAIT_CHOICE = 'wait-for-manager'

/** The words of a cause asked as one. */
export const SUPERVISOR_CAUSE_COPY = {
  title: (n: number) => `${n} runs stopped on one cause`,
  sub: (scope: string, cause: string) => `${scope} · ${cause}`,
  knownFault: 'Known fault',
  filedProject: 'Filed once in this project’s memory',
  filedGroup: 'Filed once in this group’s memory',
  looking: 'Manager is looking into it',
  found: 'Manager found the cause',
  spentOf: (spent: string, budget: string) => `${spent} of ${budget}`,
  forAll: (label: string, n: number) => `${label} — all ${n}`,
  wait: 'Wait for the manager',
  waitDetail: 'It is finding out why; its answer shows here. The runs keep their place.',
  runsWaiting: 'Runs waiting',
  openRun: 'Open run',
  also: 'Also:',
  alone: 'Answer each run alone',
  stopAll: (n: number) => `Stop all ${n}`,
  stopAllConfirm: (n: number) => `Stop all ${n} runs? Each can be revived later.`,
  stopAllYes: 'Stop them',
  cancel: 'Cancel',
  answered: (n: number, label: string) => `Answered for all ${n} runs: ${label}.`,
  answeredSome: (taken: number, n: number, label: string) =>
    `Answered for ${taken} of ${n} runs: ${label}.`,
  movedOn: (title: string) => `“${title}” had moved on, so it did not take the answer.`,
  notSent: (title: string) =>
    `The answer did not go through for “${title}”. It may still be waiting.`,
  answeredOne: (label: string) => `Answered for this run: ${label}.`,
  waiting: (n: number) => `Waiting for the manager on all ${n} runs.`,
  undo: 'Undo',
  waitingWith: (others: number) =>
    `Waiting with ${others} other run${others === 1 ? '' : 's'} on the same cause`,
  answerGoesTo: 'Answer goes to',
  allRuns: (n: number) => `All ${n} runs`,
  onlyThis: 'Only this run',
} as const
