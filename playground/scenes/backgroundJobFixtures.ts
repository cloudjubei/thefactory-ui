import {
  BACKGROUND_JOB_OUTCOME,
  JOB_GUARD_ENDED_RESULT,
  JOB_WAIT_TOOL_NAME,
} from 'thefactory-tools/constants'
import {
  backgroundJobRowView,
  type BackgroundJobCancelState,
  type BackgroundJobRowView,
  type BackgroundJobView,
  type ToolCallLike,
} from 'thefactory-ui/headless'
import type { FixtureRoutes } from './onFixtures'

const READ_AT_MS = Date.parse('2026-11-30T12:00:00Z')

const OWNER: BackgroundJobView['owner'] = {
  route: 'cli-run',
  agentRunId: 'ar-7c1d02aa',
  chatContextId: 'chat-run-7c1d02aa',
  projectId: 'thefactory-tools',
  processRunId: 'run-7c1d02aa',
}

/** One job per state, so every state reads the same fixtures. */
export const BG_JOB_IDS = {
  running: 'job-4f2a91c0',
  cancelling: 'job-7b3e0d12',
  cancelledByYou: 'job-91c4aa07',
  endedByGuard: 'job-2d8f6e31',
  alreadyEnded: 'job-c05e7b94',
  gone: 'job-e61a3f58',
} as const

const base = (jobId: string): Omit<BackgroundJobView, 'status'> => ({
  owner: OWNER,
  jobId,
  toolName: 'runProjectChecks',
  call: 'runProjectChecks({"scope":"changed"})',
  startedAt: '2026-11-30T11:39:00Z',
})

const running = (jobId: string): BackgroundJobView => ({
  ...base(jobId),
  status: 'running',
  runningForSec: 1260,
  attempt: 2,
  limitSec: 3600,
  endsBySec: 1500,
  progress: { done: 3, total: 12 },
})

export const BG_CANCEL_REASON = 'Not needed any more'

export const BG_GUARD_REASON = 'no output for 10 min'

const cancelledByYou = (jobId: string): BackgroundJobView => ({
  ...base(jobId),
  status: 'cancelled',
  tookSec: 1290,
  endedBy: { by: 'person', reason: BG_CANCEL_REASON },
  result: '',
})

const endedByGuard = (jobId: string): BackgroundJobView => ({
  ...base(jobId),
  status: 'cancelled',
  tookSec: 1860,
  endedBy: { by: 'guard', reason: BG_GUARD_REASON, limitMs: 600_000, attempt: 2 },
  result: JOB_GUARD_ENDED_RESULT('runProjectChecks', BG_GUARD_REASON),
})

const finished = (jobId: string): BackgroundJobView => ({
  ...base(jobId),
  status: 'succeeded',
  tookSec: 1320,
  result: 'All 12 check groups passed.',
})

const LISTED: readonly BackgroundJobView[] = [
  running(BG_JOB_IDS.running),
  running(BG_JOB_IDS.cancelling),
  cancelledByYou(BG_JOB_IDS.cancelledByYou),
  endedByGuard(BG_JOB_IDS.endedByGuard),
  running(BG_JOB_IDS.alreadyEnded),
]

const never = () => new Promise<never>(() => {})

/** The background jobs every state reads, and a cancel answered as its job's state needs. */
export const BG_JOB_ROUTES: FixtureRoutes = {
  '/api/v1/background-jobs': () => LISTED,
  'POST /api/v1/background-jobs/{jobId}/cancel': ({ jobId = '' }) => {
    if (jobId === BG_JOB_IDS.cancelling) return never()
    if (jobId === BG_JOB_IDS.alreadyEnded) {
      return { outcome: 'already-ended', job: finished(jobId) }
    }
    return { outcome: 'cancelled', job: cancelledByYou(jobId) }
  },
}

/** The call that carries on as the job, as its row holds it. */
export const bgCall = (jobId: string): ToolCallLike => ({
  toolCallId: `t-${jobId}`,
  name: 'runProjectChecks',
  arguments: { scope: 'changed' },
})

/** What the call answered at once: it carries on in the background. */
export const bgResult = (jobId: string) => ({ outcome: BACKGROUND_JOB_OUTCOME, jobId })

/** A `jobWait` on the job. */
export const bgWaitCall = (jobId: string): ToolCallLike => ({
  toolCallId: `w-${jobId}`,
  name: JOB_WAIT_TOOL_NAME,
  arguments: { jobId },
})

/** A `jobWait` that came back with the job still running. */
export const bgWaitRunningResult = (jobId: string) =>
  JSON.stringify({
    jobId,
    call: base(jobId).call,
    status: 'running',
    runningForSec: 1200,
    attempt: 2,
    limitSec: 3600,
    endsBySec: 1560,
    progress: { done: 3, total: 12 },
  })

/** A `jobWait` that came back with the job the guard ended, read after the run let go of it. */
export const bgWaitGuardResult = (jobId: string) =>
  JSON.stringify({
    jobId,
    call: base(jobId).call,
    status: 'cancelled',
    tookSec: 1860,
    result: JOB_GUARD_ENDED_RESULT('runProjectChecks', BG_GUARD_REASON),
  })

/** The row's job line as one state draws it, for the layout boards. */
export function bgLineView(
  which: 'running' | 'no-total' | 'cancel-failed' | 'cancelling',
): BackgroundJobRowView {
  const job: BackgroundJobView =
    which === 'no-total'
      ? { ...running(BG_JOB_IDS.running), progress: { done: 41 }, attempt: 1 }
      : running(BG_JOB_IDS.running)
  const cancel: BackgroundJobCancelState | undefined =
    which === 'cancel-failed'
      ? {
          phase: 'failed',
          reason: BG_CANCEL_REASON,
          error: 'The backend is temporarily unavailable. Try again in a moment.',
        }
      : which === 'cancelling'
        ? { phase: 'cancelling', reason: BG_CANCEL_REASON }
        : undefined
  const view = backgroundJobRowView({
    jobId: job.jobId,
    entry: { job, readAtMs: READ_AT_MS, read: true, cancel },
    nowMs: READ_AT_MS,
  })
  if (!view) throw new Error('fixture job has no view')
  return view
}
