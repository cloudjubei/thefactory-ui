import type { CliPlanUsageOutcome, CliPlanUsageReadData } from '../api/generated'

/** `cli:plan-usage-read` WS payload: how one plan read of a CLI login settled. */
export type CliPlanUsageReadEvent = CliPlanUsageReadData

/** How a plan read can settle without a reading. */
export type CliPlanNotReadOutcome = Exclude<CliPlanUsageOutcome, 'read'>

/** The line under a CLI login saying why its plan usage was not read. */
export type CliPlanNotRead = {
  text: string
  /** `error` when the read failed or could not be asked for; `muted` when the CLI gave nothing. */
  tone: 'muted' | 'error'
}

/** Where Check now stands for one CLI login. */
export type CliLoginCheck = {
  /** The sign-in check is on its way. */
  signInChecking: boolean
  /** The plan read runs: the backend has not yet said it settled. */
  planReading: boolean
  /** Why the last plan read gave no reading; absent while it runs and once one is read. */
  planNotRead?: CliPlanNotRead
  /**
   * Nothing waits for the plan read any more, as the socket came back or the read ran past the
   * longest it can take, but the backend has not said how it settled: its word, when it comes,
   * still leaves its line. Cleared once that word comes, or by the next press.
   */
  planWordOwed?: true
}

/** What happened to a CLI login's Check now. */
export type CliLoginCheckChange =
  /** Check now was pressed: the sign-in check and the plan read both start. */
  | { kind: 'pressed'; credentialId: string }
  /** The sign-in check came back, however it came out. */
  | { kind: 'sign-in-checked'; credentialId: string }
  /** The backend says a plan read of a login settled. */
  | { kind: 'plan-read'; event: CliPlanUsageReadEvent }
  /** The plan read could not be asked for: the backend refused it or was not reached. */
  | { kind: 'plan-read-refused'; credentialId: string; message: string }
  /** The plan read ran past the longest it can take, so nothing waits for it any more. */
  | { kind: 'plan-read-overdue'; credentialId: string }
  /**
   * The socket came back: the word of any plan read may have been missed while it was down, so
   * nothing waits for one any more.
   */
  | { kind: 'reconnected' }
