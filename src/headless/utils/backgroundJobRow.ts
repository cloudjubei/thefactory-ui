import {
  JOB_CANCELLED_BY_PERSON_RESULT,
  JOB_GUARD_ENDED_RESULT,
  JOB_STATUS_TOOL_NAME,
  JOB_WAIT_TOOL_NAME,
} from 'thefactory-tools/constants'
import { backgroundJobIdOf } from './backgroundJobs'
import { BACKGROUND_JOB_TEXT } from './backgroundJobRowConstants'
import type {
  BackgroundJobEntry,
  BackgroundJobOwnerKey,
  BackgroundJobRowView,
  BackgroundJobView,
  ReportedBackgroundJob,
} from './backgroundJobRowTypes'

const STATUSES: readonly string[] = ['running', 'succeeded', 'failed', 'cancelled']

const JOB_READ_TOOL = new RegExp(`(^|__|[-.:/])(${JOB_WAIT_TOOL_NAME}|${JOB_STATUS_TOOL_NAME})$`)

const MARK = '\u0000'

function asRecord(value: unknown): Record<string, unknown> | undefined {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined
}

function parsed(value: unknown): unknown {
  if (typeof value !== 'string') return value
  try {
    return JSON.parse(value)
  } catch {
    return undefined
  }
}

const count = (value: unknown): number | undefined =>
  typeof value === 'number' && Number.isFinite(value) ? value : undefined

function progressOf(value: unknown): ReportedBackgroundJob['progress'] {
  const body = asRecord(value)
  const done = count(body?.done)
  if (done === undefined) return undefined
  const total = count(body?.total)
  return total !== undefined ? { done, total } : { done }
}

/** A job as a `jobWait` or `jobStatus` result reported it — an object, JSON text, or a client's text blocks around one; `undefined` for anything else. */
export function reportedBackgroundJobOf(result: unknown): ReportedBackgroundJob | undefined {
  const value = parsed(result)
  if (Array.isArray(value)) {
    for (const block of value) {
      const reported = reportedBackgroundJobOf(asRecord(block)?.text)
      if (reported) return reported
    }
    return undefined
  }
  const body = asRecord(value)
  if (!body || typeof body.jobId !== 'string' || !STATUSES.includes(String(body.status))) {
    return undefined
  }
  const attempt = count(body.attempt)
  const limitSec = count(body.limitSec)
  const endsBySec = count(body.endsBySec)
  const progress = progressOf(body.progress)
  return {
    jobId: body.jobId,
    status: body.status as ReportedBackgroundJob['status'],
    ...(attempt !== undefined ? { attempt } : {}),
    ...(limitSec !== undefined ? { limitSec } : {}),
    ...(endsBySec !== undefined ? { endsBySec } : {}),
    ...(progress ? { progress } : {}),
    ...(typeof body.result === 'string' ? { result: body.result } : {}),
  }
}

/**
 * The job a tool row is about: the one its call carries on as in the
 * background, or the one a `jobWait` / `jobStatus` row names — bare or behind
 * a client's MCP prefix — with what that call reported. `undefined` for any
 * other row, and for a `jobStatus` of every job.
 */
export function backgroundJobOfToolRow(row: {
  name: string
  args?: unknown
  result?: unknown
}): { jobId: string; reported?: ReportedBackgroundJob } | undefined {
  const carried = backgroundJobIdOf(row.result)
  if (carried !== undefined) return { jobId: carried }
  if (!JOB_READ_TOOL.test(row.name)) return undefined
  const reported = reportedBackgroundJobOf(row.result)
  const named = asRecord(row.args)?.jobId
  const jobId = typeof named === 'string' && named ? named : reported?.jobId
  if (jobId === undefined) return undefined
  return reported && reported.jobId === jobId ? { jobId, reported } : { jobId }
}

function between(text: string, template: string): string | undefined {
  const [before = '', after = ''] = template.split(MARK)
  if (!text.startsWith(before) || !text.endsWith(after)) return undefined
  const reason = text.slice(before.length, text.length - after.length)
  return reason ? reason : undefined
}

/** Who ended a job, and why, read off the result its agent was given; `undefined` when neither a person nor the guard did. */
export function backgroundJobEndedByOf(
  result: string | undefined,
): { by: 'person' | 'guard'; reason: string } | undefined {
  if (!result) return undefined
  const person = between(result, JOB_CANCELLED_BY_PERSON_RESULT(MARK))
  if (person !== undefined) return { by: 'person', reason: person }
  const [lead = '', middle = '', tail = ''] = JOB_GUARD_ENDED_RESULT(MARK, MARK).split(MARK)
  if (!result.startsWith(lead) || !result.endsWith(tail)) return undefined
  const body = result.slice(lead.length, result.length - tail.length)
  const cut = body.lastIndexOf(middle)
  if (cut <= 0) return undefined
  return { by: 'guard', reason: body.slice(0, cut) }
}

/** The owner parts a cancel names its job by. */
export function backgroundJobOwnerKeyOf(owner: BackgroundJobView['owner']): BackgroundJobOwnerKey {
  return {
    route: owner.route,
    ...(owner.agentRunId !== undefined ? { agentRunId: owner.agentRunId } : {}),
    ...(owner.chatContextId !== undefined ? { chatContextId: owner.chatContextId } : {}),
    ...(owner.projectId !== undefined ? { projectId: owner.projectId } : {}),
  }
}

/** How long is left, in minutes, then hours and minutes. */
export function endsInSpan(seconds: number): string {
  if (seconds < 60) return '<1 min'
  const minutes = Math.ceil(seconds / 60)
  if (minutes < 60) return `${minutes} min`
  const hours = Math.floor(minutes / 60)
  const rest = minutes - hours * 60
  return rest > 0 ? `${hours} h ${rest} min` : `${hours} h`
}

type JobFacts = Pick<ReportedBackgroundJob, 'attempt' | 'progress' | 'endsBySec'>

function runningFacts(job: JobFacts, endsInSec: number | undefined): string[] {
  const facts: string[] = []
  if (job.attempt !== undefined && job.attempt > 1) {
    facts.push(BACKGROUND_JOB_TEXT.attempt(job.attempt))
  }
  if (job.progress) facts.push(BACKGROUND_JOB_TEXT.progress(job.progress.done, job.progress.total))
  if (endsInSec !== undefined) facts.push(BACKGROUND_JOB_TEXT.endsIn(endsInSpan(endsInSec)))
  return facts
}

function fractionOf(progress: JobFacts['progress']): number | undefined {
  if (!progress || progress.total === undefined || progress.total <= 0) return undefined
  return Math.min(1, Math.max(0, progress.done / progress.total))
}

function endedView(
  jobId: string,
  status: Exclude<BackgroundJobView['status'], 'running'>,
  endedBy: { by: 'person' | 'guard'; reason: string } | undefined,
): BackgroundJobRowView {
  const base = { jobId, facts: [], canCancel: false }
  if (endedBy?.by === 'guard') {
    return {
      ...base,
      state: 'ended-by-guard',
      label: BACKGROUND_JOB_TEXT.ended,
      ended: { tone: 'guard', text: BACKGROUND_JOB_TEXT.endedByGuard(endedBy.reason) },
    }
  }
  if (endedBy?.by === 'person') {
    return {
      ...base,
      state: 'cancelled-by-you',
      label: BACKGROUND_JOB_TEXT.cancelled,
      ended: { tone: 'person', text: BACKGROUND_JOB_TEXT.cancelledByYou(endedBy.reason) },
    }
  }
  if (status === 'succeeded') {
    return { ...base, state: 'succeeded', label: BACKGROUND_JOB_TEXT.succeeded }
  }
  if (status === 'failed') return { ...base, state: 'failed', label: BACKGROUND_JOB_TEXT.failed }
  return { ...base, state: 'cancelled', label: BACKGROUND_JOB_TEXT.cancelled }
}

/**
 * What a tool row says of its job: running with its try, progress and when the
 * guard ends it, and a Cancel; cancelling at once on the person's word; or how
 * it ended — by the person, with their reason, or by the guard, with its own.
 * The live read wins over what a `jobWait` / `jobStatus` call reported then.
 * `undefined` while nothing is known of the job.
 */
export function backgroundJobRowView(input: {
  jobId: string
  entry?: BackgroundJobEntry
  reported?: ReportedBackgroundJob
  nowMs: number
}): BackgroundJobRowView | undefined {
  const { jobId, entry, reported, nowMs } = input
  const cancel = entry?.cancel
  const live = entry?.job
  if (cancel?.phase === 'cancelling') {
    return {
      jobId,
      state: 'cancelling',
      label: BACKGROUND_JOB_TEXT.cancelling,
      facts: [],
      ended: { tone: 'person', text: BACKGROUND_JOB_TEXT.cancelledByYou(cancel.reason) },
      canCancel: false,
    }
  }
  if (cancel?.phase === 'already-ended' && (!live || live.status === 'running')) {
    return {
      jobId,
      state: 'ended',
      label: BACKGROUND_JOB_TEXT.alreadyEnded,
      facts: [],
      canCancel: false,
    }
  }
  if (live) {
    if (live.status !== 'running') {
      const view = endedView(
        jobId,
        live.status,
        live.endedBy ?? backgroundJobEndedByOf(live.result),
      )
      return cancel?.phase === 'already-ended'
        ? { ...view, note: BACKGROUND_JOB_TEXT.alreadyEnded }
        : view
    }
    const passedSec =
      entry?.readAtMs !== undefined ? Math.max(0, Math.floor((nowMs - entry.readAtMs) / 1000)) : 0
    const endsIn =
      live.endsBySec !== undefined ? Math.max(0, live.endsBySec - passedSec) : undefined
    const progress = fractionOf(live.progress)
    return {
      jobId,
      state: 'running',
      facts: runningFacts(live, endsIn),
      ...(progress !== undefined ? { progress } : {}),
      ...(cancel?.phase === 'failed'
        ? {
            ended: {
              tone: 'error' as const,
              text: BACKGROUND_JOB_TEXT.cancelFailedBecause(cancel.error),
            },
          }
        : {}),
      canCancel: true,
    }
  }
  if (!reported) return undefined
  if (reported.status !== 'running') {
    return endedView(jobId, reported.status, backgroundJobEndedByOf(reported.result))
  }
  const progress = fractionOf(reported.progress)
  return {
    jobId,
    state: 'running',
    facts: runningFacts(reported, undefined),
    ...(progress !== undefined ? { progress } : {}),
    canCancel: false,
  }
}

/**
 * The icon a background row shows once its job ended — a finish, a failure, a
 * stop, or the guard's warning; `undefined` while it runs or is being cancelled.
 */
export function backgroundJobIconOf(
  view: BackgroundJobRowView,
): { resultType: 'success' | 'errored' | 'aborted'; fellShort: boolean } | undefined {
  switch (view.state) {
    case 'running':
    case 'cancelling':
      return undefined
    case 'succeeded':
      return { resultType: 'success', fellShort: false }
    case 'failed':
      return { resultType: 'errored', fellShort: false }
    case 'ended-by-guard':
      return { resultType: 'aborted', fellShort: true }
    default:
      return { resultType: 'aborted', fellShort: false }
  }
}
