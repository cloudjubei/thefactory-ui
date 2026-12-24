import type { CliPlanNotReadOutcome } from './cliLoginCheckTypes'

/** WS topic saying a plan read of a CLI login settled, however it came out: `CliPlanUsageReadEvent`. */
export const CLI_PLAN_USAGE_READ_EVENT = 'cli:plan-usage-read'

/** WS topic saying a run changed a CLI login's plan windows: `CliSubscriptionWindowsChangedData`. */
export const CLI_SUBSCRIPTION_WINDOWS_CHANGED_EVENT = 'cli:subscription-windows-changed'

/**
 * How long Check now waits for its plan read to settle before it stops waiting and reads the plan
 * windows again: the 7 minutes thefactory-tools gives the CLI to start, the 60 seconds it gives its
 * reading, and 30 seconds more.
 */
export const CLI_PLAN_READ_WAIT_MS = 7 * 60_000 + 60_000 + 30_000

/** What Check now says, on the web and on a phone. */
export const CLI_LOGIN_CHECK_TEXT = {
  checkNow: 'Check now',
  checkNowHint:
    'Check whether this credential is still authenticated, and read its plan usage again',
  planNotRead: (why: string) => `Plan usage not read: ${why}`,
  /** Why a read gave no reading, when the backend did not say. */
  planNotReadWhy: {
    failed: 'The check failed.',
    'no-reading': 'The check ran, but no plan usage came back.',
    'not-reported': 'This CLI reports no plan usage.',
  } satisfies Record<CliPlanNotReadOutcome, string>,
  /** Why the plan read could not be asked for, when the error does not say. */
  planReadRefused: 'The check could not be started.',
} as const
