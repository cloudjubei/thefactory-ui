import type {
  BackgroundJobCancelOutcome,
  BackgroundJobOwnerKey,
  BackgroundJobView,
} from '../api/generated'

export type { BackgroundJobCancelOutcome, BackgroundJobOwnerKey, BackgroundJobView }

/** A job as a `jobWait` or `jobStatus` row reported it to the agent, at the time of the call. */
export type ReportedBackgroundJob = {
  jobId: string
  status: BackgroundJobView['status']
  attempt?: number
  limitSec?: number
  endsBySec?: number
  progress?: { done: number; total?: number }
  result?: string
}

/** Where a person's cancel of a job stands. */
export type BackgroundJobCancelState =
  | { phase: 'cancelling'; reason: string }
  | { phase: 'failed'; reason: string; error: string }
  | { phase: 'already-ended' }

/** One job as the store holds it: the latest read of it, and the person's cancel. */
export type BackgroundJobEntry = {
  job: BackgroundJobView | undefined
  /** When `job` was read, in ms: what its `endsBySec` counts from. */
  readAtMs: number | undefined
  /** The store has read the jobs at least once since this job was asked for. */
  read: boolean
  cancel: BackgroundJobCancelState | undefined
}

/** What a tool row says of the job its call carries on as, or reads. */
export type BackgroundJobRowState =
  | 'running'
  | 'cancelling'
  | 'cancelled-by-you'
  | 'ended-by-guard'
  | 'cancelled'
  | 'succeeded'
  | 'failed'
  | 'ended'

/** How the row's ended line reads: a person's own cancel, the guard's end, or a failed cancel. */
export type BackgroundJobEndedTone = 'person' | 'guard' | 'error'

export type BackgroundJobRowView = {
  jobId: string
  state: BackgroundJobRowState
  /** The chip: "Cancelling…", "Cancelled", "Ended"…; absent while it runs. */
  label?: string
  /** Short facts of a running job: its try, its progress, when the guard ends it. */
  facts: string[]
  /** Units done of all there are, 0–1, when the job reports a total. */
  progress?: number
  /** Why it ended, or why the cancel did not go through. */
  ended?: { tone: BackgroundJobEndedTone; text: string }
  /** The cancel found it had already ended. */
  note?: string
  canCancel: boolean
}

/** The row's job line: facts as chips beside one another, or a bar with the facts under it. */
export type BackgroundJobLineLayout = 'chips' | 'bar'
