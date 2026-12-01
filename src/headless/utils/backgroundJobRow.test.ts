import { describe, expect, it } from 'vitest'
import {
  BACKGROUND_JOB_OUTCOME,
  JOB_CANCELLED_BY_PERSON_RESULT,
  JOB_GUARD_ENDED_RESULT,
} from 'thefactory-tools/constants'
import {
  backgroundJobEndedByOf,
  backgroundJobIconOf,
  backgroundJobOfToolRow,
  backgroundJobOwnerKeyOf,
  backgroundJobRowView,
  endsInSpan,
  reportedBackgroundJobOf,
} from './backgroundJobRow'
import type { BackgroundJobEntry, BackgroundJobView } from './backgroundJobRowTypes'

const NOW = Date.parse('2026-11-30T12:00:00Z')

const running = (extra: Partial<BackgroundJobView> = {}): BackgroundJobView => ({
  owner: { route: 'cli-run', agentRunId: 'ar-1', chatContextId: 'chat-1', projectId: 'p-1' },
  jobId: 'job-1',
  toolName: 'runProjectChecks',
  call: 'runProjectChecks({})',
  status: 'running',
  startedAt: '2026-11-30T11:40:00Z',
  runningForSec: 1200,
  ...extra,
})

const ended = (extra: Partial<BackgroundJobView>): BackgroundJobView => {
  const { runningForSec: _running, ...rest } = running()
  return { ...rest, tookSec: 1300, result: '', ...extra }
}

const entry = (extra: Partial<BackgroundJobEntry> = {}): BackgroundJobEntry => ({
  job: running(),
  readAtMs: NOW,
  read: true,
  cancel: undefined,
  ...extra,
})

describe('backgroundJobOfToolRow', () => {
  it('reads the job a call carries on as off its background result', () => {
    const result = { outcome: BACKGROUND_JOB_OUTCOME, jobId: 'job-1' }
    expect(backgroundJobOfToolRow({ name: 'runProjectChecks', result })).toEqual({
      jobId: 'job-1',
    })
    expect(
      backgroundJobOfToolRow({ name: 'runProjectChecks', result: JSON.stringify(result) }),
    ).toEqual({ jobId: 'job-1' })
  })

  it('reads the job a jobWait or jobStatus row names, bare or behind an MCP prefix, with what it reported', () => {
    const view = { jobId: 'job-1', call: 'x', status: 'running', runningForSec: 5, attempt: 2 }
    expect(
      backgroundJobOfToolRow({
        name: 'jobWait',
        args: { jobId: 'job-1' },
        result: JSON.stringify(view),
      }),
    ).toEqual({ jobId: 'job-1', reported: { jobId: 'job-1', status: 'running', attempt: 2 } })
    expect(
      backgroundJobOfToolRow({ name: 'mcp__overseer__jobStatus', args: { jobId: 'job-2' } }),
    ).toEqual({ jobId: 'job-2' })
    expect(backgroundJobOfToolRow({ name: 'overseer.jobWait', result: view })).toEqual({
      jobId: 'job-1',
      reported: { jobId: 'job-1', status: 'running', attempt: 2 },
    })
  })

  it('reads nothing off other rows, a jobStatus of every job, or a job tool with no job named', () => {
    expect(backgroundJobOfToolRow({ name: 'readFile', result: { jobId: 'job-1' } })).toBeUndefined()
    expect(backgroundJobOfToolRow({ name: 'myjobWait', args: { jobId: 'job-1' } })).toBeUndefined()
    expect(
      backgroundJobOfToolRow({
        name: 'jobStatus',
        result: JSON.stringify([{ jobId: 'job-1', status: 'running' }]),
      }),
    ).toBeUndefined()
    expect(backgroundJobOfToolRow({ name: 'jobWait', args: {} })).toBeUndefined()
    expect(backgroundJobOfToolRow({ name: 'jobCancel', args: { jobId: 'job-1' } })).toBeUndefined()
  })
})

describe('reportedBackgroundJobOf', () => {
  it('reads a job view as an object, JSON text, or text blocks around one', () => {
    const view = {
      jobId: 'job-1',
      call: 'x',
      status: 'running',
      runningForSec: 5,
      limitSec: 600,
      endsBySec: 300,
      progress: { done: 3, total: 10 },
    }
    const reported = {
      jobId: 'job-1',
      status: 'running',
      limitSec: 600,
      endsBySec: 300,
      progress: { done: 3, total: 10 },
    }
    expect(reportedBackgroundJobOf(view)).toEqual(reported)
    expect(reportedBackgroundJobOf(JSON.stringify(view))).toEqual(reported)
    expect(reportedBackgroundJobOf([{ type: 'text', text: JSON.stringify(view) }])).toEqual(
      reported,
    )
  })

  it('keeps an ended job’s result, and drops fields of the wrong kind', () => {
    expect(
      reportedBackgroundJobOf({
        jobId: 'job-1',
        status: 'failed',
        tookSec: 9,
        result: 'boom',
        attempt: 'two',
        progress: { done: 'x' },
      }),
    ).toEqual({ jobId: 'job-1', status: 'failed', result: 'boom' })
  })

  it('reads nothing off what is not one job', () => {
    expect(reportedBackgroundJobOf('not json')).toBeUndefined()
    expect(reportedBackgroundJobOf({ jobId: 'job-1', status: 'paused' })).toBeUndefined()
    expect(reportedBackgroundJobOf({ status: 'running' })).toBeUndefined()
    expect(reportedBackgroundJobOf(undefined)).toBeUndefined()
    expect(reportedBackgroundJobOf([{ type: 'text', text: 'hello' }])).toBeUndefined()
  })
})

describe('backgroundJobEndedByOf', () => {
  it('reads who ended a job, and why, off the result its agent was given', () => {
    expect(
      backgroundJobEndedByOf(JOB_GUARD_ENDED_RESULT('runProjectChecks', 'no output for 10 min')),
    ).toEqual({ by: 'guard', reason: 'no output for 10 min' })
    expect(backgroundJobEndedByOf(JOB_CANCELLED_BY_PERSON_RESULT('Wrong branch'))).toEqual({
      by: 'person',
      reason: 'Wrong branch',
    })
  })

  it('reads nothing off any other result', () => {
    expect(backgroundJobEndedByOf('All 12 checks passed')).toBeUndefined()
    expect(backgroundJobEndedByOf(undefined)).toBeUndefined()
  })
})

describe('backgroundJobOwnerKeyOf', () => {
  it('keeps only the owner parts a cancel names its job by', () => {
    expect(
      backgroundJobOwnerKeyOf({
        route: 'api-run',
        agentRunId: 'ar-1',
        chatContextId: 'chat-1',
        projectId: 'p-1',
        processRunId: 'run-1',
      }),
    ).toEqual({ route: 'api-run', agentRunId: 'ar-1', chatContextId: 'chat-1', projectId: 'p-1' })
    expect(backgroundJobOwnerKeyOf({ route: 'api-chat' })).toEqual({ route: 'api-chat' })
  })
})

describe('endsInSpan', () => {
  it('says how long is left in minutes, then hours and minutes', () => {
    expect(endsInSpan(0)).toBe('<1 min')
    expect(endsInSpan(59)).toBe('<1 min')
    expect(endsInSpan(61)).toBe('2 min')
    expect(endsInSpan(3600)).toBe('1 h')
    expect(endsInSpan(3600 + 25 * 60)).toBe('1 h 25 min')
  })
})

describe('backgroundJobRowView', () => {
  it('shows nothing until the job is known', () => {
    expect(backgroundJobRowView({ jobId: 'job-1', nowMs: NOW })).toBeUndefined()
    expect(
      backgroundJobRowView({
        jobId: 'job-1',
        entry: entry({ job: undefined, read: true }),
        nowMs: NOW,
      }),
    ).toBeUndefined()
  })

  it('shows a running job’s try, progress and when the guard ends it, counting down from the read, with Cancel', () => {
    const view = backgroundJobRowView({
      jobId: 'job-1',
      entry: entry({
        job: running({ attempt: 2, endsBySec: 900, progress: { done: 3, total: 12 } }),
        readAtMs: NOW - 5 * 60_000,
      }),
      nowMs: NOW,
    })
    expect(view).toEqual({
      jobId: 'job-1',
      state: 'running',
      facts: ['Try 2', '3 of 12', 'Ends in 10 min'],
      progress: 0.25,
      canCancel: true,
    })
  })

  it('leaves out a first try, and a progress with no total has no bar', () => {
    const view = backgroundJobRowView({
      jobId: 'job-1',
      entry: entry({ job: running({ attempt: 1, progress: { done: 4 } }) }),
      nowMs: NOW,
    })
    expect(view?.facts).toEqual(['4 done'])
    expect(view?.progress).toBeUndefined()
  })

  it('reads at once as cancelling, with the person’s reason, and offers no second cancel', () => {
    const view = backgroundJobRowView({
      jobId: 'job-1',
      entry: entry({ cancel: { phase: 'cancelling', reason: 'Wrong branch' } }),
      nowMs: NOW,
    })
    expect(view).toEqual({
      jobId: 'job-1',
      state: 'cancelling',
      label: 'Cancelling…',
      facts: [],
      ended: { tone: 'person', text: 'Cancelled by you: Wrong branch' },
      canCancel: false,
    })
  })

  it('after a cancel that failed, runs on with why, and offers Cancel again', () => {
    const view = backgroundJobRowView({
      jobId: 'job-1',
      entry: entry({ cancel: { phase: 'failed', reason: 'x', error: 'Backend down' } }),
      nowMs: NOW,
    })
    expect(view?.state).toBe('running')
    expect(view?.ended).toEqual({ tone: 'error', text: 'Could not cancel: Backend down' })
    expect(view?.canCancel).toBe(true)
  })

  it('shows a person’s cancel and a guard’s end with their reasons', () => {
    expect(
      backgroundJobRowView({
        jobId: 'job-1',
        entry: entry({
          job: ended({ status: 'cancelled', endedBy: { by: 'person', reason: 'Wrong branch' } }),
        }),
        nowMs: NOW,
      }),
    ).toEqual({
      jobId: 'job-1',
      state: 'cancelled-by-you',
      label: 'Cancelled',
      facts: [],
      ended: { tone: 'person', text: 'Cancelled by you: Wrong branch' },
      canCancel: false,
    })
    expect(
      backgroundJobRowView({
        jobId: 'job-1',
        entry: entry({
          job: ended({
            status: 'cancelled',
            endedBy: { by: 'guard', reason: 'no output for 10 min', attempt: 2 },
          }),
        }),
        nowMs: NOW,
      }),
    ).toEqual({
      jobId: 'job-1',
      state: 'ended-by-guard',
      label: 'Ended',
      facts: [],
      ended: { tone: 'guard', text: 'Ended: no output for 10 min' },
      canCancel: false,
    })
  })

  it('reads who ended it off the result when the job is no longer listed', () => {
    const view = backgroundJobRowView({
      jobId: 'job-1',
      reported: {
        jobId: 'job-1',
        status: 'cancelled',
        result: JOB_GUARD_ENDED_RESULT('runProjectChecks', 'ran past its 30 min limit'),
      },
      nowMs: NOW,
    })
    expect(view?.state).toBe('ended-by-guard')
    expect(view?.ended?.text).toBe('Ended: ran past its 30 min limit')
  })

  it('names the plain ends: an agent’s own cancel, a finish, a failure', () => {
    const stateOf = (job: BackgroundJobView) =>
      backgroundJobRowView({ jobId: 'job-1', entry: entry({ job }), nowMs: NOW })
    expect(stateOf(ended({ status: 'cancelled' }))).toMatchObject({
      state: 'cancelled',
      label: 'Cancelled',
    })
    expect(stateOf(ended({ status: 'succeeded' }))).toMatchObject({
      state: 'succeeded',
      label: 'Finished',
    })
    expect(stateOf(ended({ status: 'failed' }))).toMatchObject({
      state: 'failed',
      label: 'Failed',
    })
  })

  it('says a cancel found the job already ended, beside how it ended', () => {
    const view = backgroundJobRowView({
      jobId: 'job-1',
      entry: entry({ job: ended({ status: 'succeeded' }), cancel: { phase: 'already-ended' } }),
      nowMs: NOW,
    })
    expect(view).toMatchObject({ state: 'succeeded', note: 'Already ended', canCancel: false })
  })

  it('a cancel that found no job left reads as ended, whatever the last read said', () => {
    const view = backgroundJobRowView({
      jobId: 'job-1',
      entry: entry({ cancel: { phase: 'already-ended' } }),
      nowMs: NOW,
    })
    expect(view).toEqual({
      jobId: 'job-1',
      state: 'ended',
      label: 'Already ended',
      facts: [],
      canCancel: false,
    })
  })

  it('a reported running job not yet read live shows its try and progress, no countdown and no Cancel', () => {
    const view = backgroundJobRowView({
      jobId: 'job-1',
      reported: { jobId: 'job-1', status: 'running', attempt: 3, endsBySec: 60 },
      nowMs: NOW,
    })
    expect(view).toEqual({ jobId: 'job-1', state: 'running', facts: ['Try 3'], canCancel: false })
  })

  it('a reported running job read live as gone shows nothing it cannot stand behind', () => {
    const view = backgroundJobRowView({
      jobId: 'job-1',
      entry: entry({ job: undefined }),
      reported: { jobId: 'job-1', status: 'running', attempt: 3 },
      nowMs: NOW,
    })
    expect(view).toEqual({ jobId: 'job-1', state: 'running', facts: ['Try 3'], canCancel: false })
  })
})

describe('backgroundJobIconOf', () => {
  const viewIn = (state: Parameters<typeof backgroundJobIconOf>[0]['state']) =>
    backgroundJobIconOf({ jobId: 'job-1', state, facts: [], canCancel: false })

  it('keeps the row’s own icon while the job runs or is being cancelled', () => {
    expect(viewIn('running')).toBeUndefined()
    expect(viewIn('cancelling')).toBeUndefined()
  })

  it('shows how the job ended: a finish, a failure, a stop, or the guard’s warning', () => {
    expect(viewIn('succeeded')).toEqual({ resultType: 'success', fellShort: false })
    expect(viewIn('failed')).toEqual({ resultType: 'errored', fellShort: false })
    expect(viewIn('cancelled')).toEqual({ resultType: 'aborted', fellShort: false })
    expect(viewIn('cancelled-by-you')).toEqual({ resultType: 'aborted', fellShort: false })
    expect(viewIn('ended')).toEqual({ resultType: 'aborted', fellShort: false })
    expect(viewIn('ended-by-guard')).toEqual({ resultType: 'aborted', fellShort: true })
  })
})

describe('backgroundJobRowView before a read', () => {
  it('counts no time back from a read that is later than the clock', () => {
    const view = backgroundJobRowView({
      jobId: 'job-1',
      entry: entry({ job: running({ endsBySec: 600 }), readAtMs: NOW + 90_000 }),
      nowMs: NOW,
    })
    expect(view?.facts).toEqual(['Ends in 10 min'])
  })
})
