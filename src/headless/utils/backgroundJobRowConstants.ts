import type { BackgroundJobEntry, BackgroundJobLineLayout } from './backgroundJobRowTypes'

/** A job nothing is known of yet. */
export const BACKGROUND_JOB_UNKNOWN_ENTRY: BackgroundJobEntry = {
  job: undefined,
  readAtMs: undefined,
  read: false,
  cancel: undefined,
}

/** How often the jobs are read again while a row shows one still running. */
export const BACKGROUND_JOBS_POLL_MS = 5_000

/** How often a running job's row counts down to when the guard ends it. */
export const BACKGROUND_JOB_TICK_MS = 15_000

/** The reason a person's cancel starts with; they may change it. */
export const BACKGROUND_JOB_DEFAULT_CANCEL_REASON = 'Not needed any more'

export const BACKGROUND_JOB_TEXT = {
  cancel: 'Cancel',
  cancelLabel: 'Cancel this background job',
  confirmAsk: 'Cancel this job?',
  confirmCancel: 'Cancel job',
  keep: 'Keep running',
  reasonLabel: 'Reason',
  reasonHint: 'The agent is told why.',
  cancelling: 'Cancelling…',
  cancelled: 'Cancelled',
  ended: 'Ended',
  succeeded: 'Finished',
  failed: 'Failed',
  alreadyEnded: 'Already ended',
  readFailed: 'Could not read the background jobs',
  cancelFailed: 'Could not cancel the job',
  attempt: (attempt: number) => `Try ${attempt}`,
  progress: (done: number, total?: number) =>
    total !== undefined ? `${done} of ${total}` : `${done} done`,
  endsIn: (span: string) => `Ends in ${span}`,
  endedByGuard: (reason: string) => `Ended: ${reason}`,
  cancelledByYou: (reason: string) => `Cancelled by you: ${reason}`,
  cancelFailedBecause: (error: string) => `Could not cancel: ${error}`,
} as const

export const BACKGROUND_JOB_LINE_LAYOUTS: readonly BackgroundJobLineLayout[] = ['chips', 'bar']

export const BACKGROUND_JOB_DEFAULT_LINE_LAYOUT: BackgroundJobLineLayout = 'chips'

export const BACKGROUND_JOB_LINE_LAYOUT_LABELS: Readonly<Record<BackgroundJobLineLayout, string>> =
  {
    chips: 'Chips',
    bar: 'Progress bar',
  }
