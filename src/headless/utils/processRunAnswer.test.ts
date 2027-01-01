import { describe, expect, it } from 'vitest'
import type {
  ProcessPark,
  ProcessParkChoice,
  ProcessResumeChoice,
  ProcessRun,
} from 'thefactory-tools/types'

import { processParkAnswersView } from './processParkAnswers'
import {
  optimisticAnsweredRun,
  optimisticMirrorRun,
  parkPendingAnswerKey,
  processAnswerPendingLine,
  processRunAnsweredDone,
  processRunAnswering,
  processRunRecordIsStale,
  processResumeAnswer,
  processRunShownWhileAnswering,
} from './processRunAnswer'
import {
  PROCESS_ANSWER_PENDING_FALLBACK,
  PROCESS_FINISH_BY_HAND,
} from './processRunAnswerConstants'

type RunInput = Partial<Omit<ProcessRun, 'park'>> & { park?: Partial<ProcessPark> }

const run = (over: RunInput = {}): ProcessRun =>
  ({
    id: 'r1',
    projectId: 'p',
    title: 'Feature',
    status: 'parked',
    plan: {
      steps: [
        { id: 'implement', name: 'Implement', kind: 'agent' },
        { id: 'checks', name: 'Checks', kind: 'check' },
      ],
    },
    ledger: [{ id: 'c1', stepId: 'checks', iteration: 2, status: 'done', outcome: 'failed' }],
    loopCounts: {},
    workBranch: { name: 'work/x', baseRef: 'main' },
    startedAt: 0,
    updatedAt: 10,
    park: { reason: 'step-failed', stepId: 'checks', message: 'Checks failed.', parkedAt: 5 },
    ...over,
  }) as unknown as ProcessRun

const gate = run({
  park: { reason: 'gate', stepId: 'checks', message: 'Approve?', parkedAt: 6 },
})

const choice = (c: ProcessParkChoice['choice'], extra: Partial<ProcessParkChoice> = {}) => ({
  choice: c,
  label: `${c} label`,
  detail: `${c} detail`,
  ...extra,
})

describe('optimisticAnsweredRun', () => {
  it('reads a stop answered with a way on as running at the step it stopped at, its stop gone', () => {
    const shown = optimisticAnsweredRun(
      run({ cursor: { stepId: 'checks', iteration: 2 } }),
      'retry',
    )
    expect(shown?.status).toBe('running')
    expect(shown && 'park' in shown).toBe(false)
    expect(shown?.cursor).toEqual({ stepId: 'checks', iteration: 2 })
  })

  it('puts the step it stopped at in front when the run kept no place, on its latest pass', () => {
    expect(optimisticAnsweredRun(run(), 'update-base')?.cursor).toEqual({
      stepId: 'checks',
      iteration: 2,
    })
    expect(optimisticAnsweredRun(run({ ledger: [] }), 'update-base')?.cursor).toEqual({
      stepId: 'checks',
      iteration: 1,
    })
  })

  it('keeps the run’s place when the stop names no step', () => {
    const stopped = run({
      cursor: { stepId: 'implement', iteration: 1 },
      park: { reason: 'budget-spent', message: 'Budget spent.', parkedAt: 5 },
    })
    expect(optimisticAnsweredRun(stopped, 'continue')?.cursor).toEqual({
      stepId: 'implement',
      iteration: 1,
    })
  })

  it('changes nothing else of the record and leaves the one it was given alone', () => {
    const stopped = run()
    const shown = optimisticAnsweredRun(stopped, 'recheck')
    expect(shown?.ledger).toBe(stopped.ledger)
    expect(shown?.updatedAt).toBe(stopped.updatedAt)
    expect(stopped.status).toBe('parked')
    expect(stopped.park?.parkedAt).toBe(5)
  })

  it.each<ProcessResumeChoice>([
    'continue',
    'retry',
    'allow',
    'allow-site',
    'resolved',
    'more-info',
    'update-base',
    'resolve-base-conflict',
    'send-to-developer',
    'recheck',
    'recapture',
    'accept-dropped-change',
  ])('assumes %s goes on', (answer) => {
    expect(optimisticAnsweredRun(run(), answer)?.status).toBe('running')
  })

  it.each<ProcessResumeChoice>([
    'abandon',
    'close-unmerged',
    'reject',
    'approve',
    'request-changes',
    'accept-with-follow-ups',
    'change-proof',
    'split-follow-up',
  ])('assumes nothing for %s, which may end the run or decide where it goes', (answer) => {
    expect(optimisticAnsweredRun(run(), answer)).toBeUndefined()
  })

  it('assumes nothing at a gate, whatever the answer', () => {
    expect(optimisticAnsweredRun(gate, 'continue')).toBeUndefined()
    expect(optimisticAnsweredRun(gate, 'retry')).toBeUndefined()
  })

  it('assumes nothing for a run that is not stopped, or whose stop is another run’s', () => {
    expect(optimisticAnsweredRun(run({ status: 'running', park: undefined }), 'retry')).toBe(
      undefined,
    )
    expect(
      optimisticAnsweredRun(
        run({ park: { reason: 'step-failed', message: 'm', parkedAt: 5, childRunId: 'c' } }),
        'retry',
      ),
    ).toBeUndefined()
  })
})

describe('optimisticAnsweredRun at a sign-off that changes no repo', () => {
  const signOff = (over: RunInput = {}, after: ProcessRun['plan']['steps'] = []): ProcessRun =>
    run({
      plan: {
        steps: [
          { id: 'report', name: 'Report', kind: 'report' },
          { id: 'sign-off', name: 'Sign-off', kind: 'gate' },
          ...after,
        ],
      } as unknown as ProcessRun['plan'],
      ledger: [
        { id: 'r1', stepId: 'report', iteration: 1, status: 'done', outcome: 'passed' },
        { id: 'g1', stepId: 'sign-off', iteration: 1, status: 'running' },
      ] as ProcessRun['ledger'],
      park: { reason: 'gate', stepId: 'sign-off', message: 'Read the report.', parkedAt: 6 },
      ...over,
    })
  const repoFree = (over: RunInput = {}, after: ProcessRun['plan']['steps'] = []) => {
    const stopped = signOff({ workBranch: undefined, ...over }, after)
    return { ...stopped, plan: { ...stopped.plan, repoEffects: 'none' as const } }
  }
  const cleanup = [
    { id: 'cleanup', name: 'Cleanup', kind: 'cleanup' },
  ] as ProcessRun['plan']['steps']

  it('reads an approval that ends a run of a process changing no repo as done at once', () => {
    const shown = optimisticAnsweredRun(repoFree(), 'approve')
    expect(shown?.status).toBe('succeeded')
    expect(shown && 'park' in shown).toBe(false)
    expect(shown && 'cursor' in shown).toBe(false)
    expect(shown?.integration).toBeUndefined()
    expect(shown?.ledger.at(-1)).toMatchObject({
      stepId: 'sign-off',
      status: 'done',
      outcome: 'passed',
    })
    expect(shown?.ledger[0]).toEqual(repoFree().ledger[0])
  })

  it('reads it done when only a cleanup follows, and of a run that holds a branch from before', () => {
    expect(optimisticAnsweredRun(repoFree({}, cleanup), 'approve')?.status).toBe('succeeded')
    const branched = repoFree({ workBranch: { name: 'factory/x', baseRef: 'main', baseSha: 'b' } })
    expect(optimisticAnsweredRun(branched, 'approve')?.integration).toBeUndefined()
    expect(optimisticAnsweredRun(branched, 'approve')?.status).toBe('succeeded')
  })

  it('reads the last approval of a run on no work branch as done', () => {
    expect(optimisticAnsweredRun(signOff({ workBranch: undefined }), 'approve')?.status).toBe(
      'succeeded',
    )
  })

  it('reads a way-less approval of work whose branch committed nothing as done, nothing changed', () => {
    const shown = optimisticAnsweredRun(signOff({}, cleanup), 'approve', { wayless: true })
    expect(shown?.status).toBe('succeeded')
    expect(shown?.integration).toEqual({ status: 'already-landed', committedNothing: true, at: 6 })
  })

  it('assumes nothing of an approval that brings work in, or that more work follows', () => {
    expect(optimisticAnsweredRun(signOff(), 'approve')).toBeUndefined()
    expect(optimisticAnsweredRun(signOff(), 'approve', { wayless: false })).toBeUndefined()
    const more = [{ id: 'publish', name: 'Publish', kind: 'agent' }] as ProcessRun['plan']['steps']
    expect(optimisticAnsweredRun(repoFree({}, more), 'approve')).toBeUndefined()
    expect(optimisticAnsweredRun(signOff({}, more), 'approve', { wayless: true })).toBeUndefined()
  })

  it('assumes nothing of a run changing a repo on a branch, approved at a last gate that is no sign-off', () => {
    const confirm = run({
      plan: {
        steps: [
          { id: 'report', name: 'Report', kind: 'report' },
          { id: 'confirm', name: 'Confirm', kind: 'gate', gateKind: 'publish' },
          ...cleanup,
        ],
      } as unknown as ProcessRun['plan'],
      park: { reason: 'gate', stepId: 'confirm', message: 'Confirm?', parkedAt: 6 },
    })
    expect(optimisticAnsweredRun(confirm, 'approve')).toBeUndefined()
    expect(optimisticAnsweredRun(confirm, 'approve', { wayless: true })).toBeUndefined()
    expect(optimisticAnsweredRun({ ...confirm, workBranch: undefined }, 'approve')?.status).toBe(
      'succeeded',
    )
  })

  it('assumes nothing of a group’s leg or a nested run, nor of any other answer', () => {
    expect(
      optimisticAnsweredRun(signOff({ groupRunId: 'g' }, cleanup), 'approve', { wayless: true }),
    ).toBeUndefined()
    expect(optimisticAnsweredRun(repoFree({ groupRunId: 'g' }), 'approve')).toBeUndefined()
    expect(optimisticAnsweredRun(repoFree({ parentRunId: 'p' }), 'approve')).toBeUndefined()
    expect(optimisticAnsweredRun(repoFree(), 'request-changes')).toBeUndefined()
    expect(optimisticAnsweredRun(repoFree(), 'reject')).toBeUndefined()
  })

  it('is what is shown while a way-less approval is on its way', () => {
    const stopped = signOff({}, cleanup)
    const answering = processRunAnswering(stopped, {
      choice: 'approve',
      parkedAt: 6,
      wayless: true,
    })
    expect(processRunShownWhileAnswering(stopped, answering)?.status).toBe('succeeded')
    const withWay = processRunAnswering(stopped, { choice: 'approve', parkedAt: 6 })
    expect(processRunShownWhileAnswering(stopped, withWay)).toBe(stopped)
  })
})

describe('processRunAnswering', () => {
  it('is the answer on its way with the stop it answers, while the run still holds that stop', () => {
    const stopped = run()
    expect(processRunAnswering(stopped, { choice: 'retry', parkedAt: 5 })).toEqual({
      choice: 'retry',
      parkedAt: 5,
      stopped,
    })
  })

  it('is nothing once the run moved on from that stop, or holds none', () => {
    expect(processRunAnswering(run(), { choice: 'retry', parkedAt: 4 })).toBeUndefined()
    expect(
      processRunAnswering(run({ status: 'running', park: undefined }), {
        choice: 'retry',
        parkedAt: 5,
      }),
    ).toBeUndefined()
    expect(processRunAnswering(undefined, { choice: 'retry', parkedAt: 5 })).toBeUndefined()
    expect(processRunAnswering(run(), undefined)).toBeUndefined()
  })
})

describe('processRunShownWhileAnswering', () => {
  it('shows the run going on while an answer that carries on is on its way', () => {
    const stopped = run()
    const answering = processRunAnswering(stopped, { choice: 'retry', parkedAt: 5 })
    expect(processRunShownWhileAnswering(stopped, answering)?.status).toBe('running')
  })

  it('shows the record as it is when nothing can be assumed, or nothing is on its way', () => {
    const stopped = run()
    const ending = processRunAnswering(stopped, { choice: 'abandon', parkedAt: 5 })
    expect(processRunShownWhileAnswering(stopped, ending)).toBe(stopped)
    expect(processRunShownWhileAnswering(stopped, undefined)).toBe(stopped)
    expect(processRunShownWhileAnswering(undefined, undefined)).toBeUndefined()
  })

  it('shows a run finished by hand from its feature’s stop going on at the step chosen', () => {
    const story = run({
      plan: {
        steps: [
          { id: 'features:f1', name: 'Add the fonts', kind: 'process' },
          { id: 'checks', name: 'Checks', kind: 'check' },
        ],
      } as ProcessRun['plan'],
      ledger: [],
      park: {
        reason: 'step-failed',
        stepId: 'features:f1',
        childRunId: 'feature-run',
        parkedAt: 5,
      },
    })
    const answering = processRunAnswering(story, {
      choice: PROCESS_FINISH_BY_HAND,
      toStepId: 'checks',
      parkedAt: 5,
    })
    const shown = processRunShownWhileAnswering(story, answering)
    expect(shown).toMatchObject({ status: 'running', cursor: { stepId: 'checks' } })
    expect(shown?.park).toBeUndefined()
  })
})

describe('optimisticMirrorRun', () => {
  const parent = run({
    id: 'parent',
    plan: { steps: [{ id: 'feature', name: 'Feature', kind: 'process' }] } as ProcessRun['plan'],
    ledger: [],
    park: { reason: 'step-failed', stepId: 'feature', message: 'm', parkedAt: 5, childRunId: 'r1' },
  })

  it('reads the parent as going on while its nested run’s stop is shown answered', () => {
    const nested = optimisticAnsweredRun(run(), 'retry')
    const shown = optimisticMirrorRun(parent, nested)
    expect(shown.status).toBe('running')
    expect('park' in shown).toBe(false)
    expect(shown.cursor).toEqual({ stepId: 'feature', iteration: 1 })
  })

  it('leaves the parent as it is while the nested run still reads stopped, or is another run', () => {
    expect(optimisticMirrorRun(parent, run())).toBe(parent)
    expect(optimisticMirrorRun(parent, undefined)).toBe(parent)
    expect(optimisticMirrorRun(parent, { ...run(), id: 'other', status: 'running' })).toBe(parent)
  })

  it('leaves a parent stopped on its own question alone', () => {
    const own = run({ id: 'parent' })
    expect(optimisticMirrorRun(own, optimisticAnsweredRun(run(), 'retry'))).toBe(own)
  })
})

describe('processRunRecordIsStale', () => {
  it('is true only for a record older than the one held', () => {
    expect(processRunRecordIsStale({ updatedAt: 10 }, { updatedAt: 9 })).toBe(true)
    expect(processRunRecordIsStale({ updatedAt: 10 }, { updatedAt: 10 })).toBe(false)
    expect(processRunRecordIsStale({ updatedAt: 10 }, { updatedAt: 11 })).toBe(false)
  })

  it('takes any record when none is held, or either carries no time', () => {
    expect(processRunRecordIsStale(undefined, { updatedAt: 1 })).toBe(false)
    expect(processRunRecordIsStale({}, { updatedAt: 1 })).toBe(false)
    expect(processRunRecordIsStale({ updatedAt: 10 }, {})).toBe(false)
  })
})

describe('processAnswerPendingLine', () => {
  it('names the base an update brings in', () => {
    expect(processAnswerPendingLine({ choice: 'update-base' }, run())).toBe('Bringing main in…')
    expect(
      processAnswerPendingLine({ choice: 'update-base' }, run({ workBranch: undefined })),
    ).toBe('Bringing the base in…')
  })

  it('says what a known answer is doing', () => {
    expect(processAnswerPendingLine({ choice: 'retry' }, run())).toBe('Trying again…')
    expect(processAnswerPendingLine({ choice: 'abandon' }, run())).toBe('Stopping the run…')
  })

  it('falls back to carrying on for a way on a step offers, and any answer it has no words for', () => {
    expect(processAnswerPendingLine({ choice: 'retry', recovery: 'merge-anyway' }, run())).toBe(
      PROCESS_ANSWER_PENDING_FALLBACK,
    )
    expect(processAnswerPendingLine({ choice: 'continue' }, run())).toBe(
      PROCESS_ANSWER_PENDING_FALLBACK,
    )
    expect(PROCESS_ANSWER_PENDING_FALLBACK).toBe('Carrying on…')
  })
})

describe('parkPendingAnswerKey', () => {
  const rerun = { id: 'rerun', label: 'Re-run failed checks', detail: 'Run them.' }
  const offered: ProcessParkChoice[] = [
    choice('update-base'),
    choice('retry', { primary: true }),
    choice('recover', { recovery: rerun }),
    choice('continue'),
    choice('abandon'),
  ]

  it('is nothing while no answer is on its way', () => {
    expect(parkPendingAnswerKey(processParkAnswersView(offered), undefined)).toBeUndefined()
  })

  it('finds the answer in front, another answer, and a quiet one', () => {
    const view = processParkAnswersView(offered)
    expect(parkPendingAnswerKey(view, { choice: 'retry' })).toBe('retry')
    expect(parkPendingAnswerKey(view, { choice: 'update-base' })).toBe('update-base')
    expect(parkPendingAnswerKey(view, { choice: 'abandon' })).toBe('abandon')
  })

  it('tells a way on a step offers from trying again, by its id', () => {
    const view = processParkAnswersView(offered)
    expect(parkPendingAnswerKey(view, { choice: 'retry', recovery: 'rerun' })).toBe('recover:rerun')
    expect(parkPendingAnswerKey(view, { choice: 'retry', recovery: 'unknown' })).toBeUndefined()
  })

  it('goes by the one that was pressed among several on one choice, whatever words went with it', () => {
    const view = processParkAnswersView(offered, {
      answers: [
        { choice: 'retry', label: 'With a hint', note: 'Use the fixture.' },
        { choice: 'retry', label: 'With another', note: 'Use the other one.' },
      ],
    })
    for (const pressed of ['retry:0', 'retry:1', 'retry']) {
      expect(parkPendingAnswerKey(view, { choice: 'retry', pressed })).toBe(pressed)
    }
    expect(parkPendingAnswerKey(view, { choice: 'retry' })).toBe('retry')
    expect(parkPendingAnswerKey(view, { choice: 'retry', pressed: 'retry:9' })).toBe('retry')
  })

  it('is nothing for an answer the stop does not offer', () => {
    expect(
      parkPendingAnswerKey(processParkAnswersView(offered), { choice: 'approve' }),
    ).toBeUndefined()
  })
})

describe('processRunAnsweredDone', () => {
  it('holds while an answer is on its way and the run shown already reads as done', () => {
    expect(processRunAnsweredDone({ status: 'succeeded' }, { choice: 'approve' })).toBe(true)
  })

  it('does not hold with no answer on its way, or a run still going or stopped', () => {
    expect(processRunAnsweredDone({ status: 'succeeded' }, undefined)).toBe(false)
    expect(processRunAnsweredDone({ status: 'running' }, { choice: 'retry' })).toBe(false)
    expect(processRunAnsweredDone({ status: 'parked' }, { choice: 'approve' })).toBe(false)
  })
})

describe('processAnswerPendingLine for accepting with follow-ups', () => {
  it('names what is on its way', () => {
    expect(processAnswerPendingLine({ choice: 'accept-with-follow-ups' }, run())).toBe(
      'Filing the follow-ups…',
    )
  })
})

describe('processResumeAnswer', () => {
  it('marks an approval that chose no way of bringing the work in as way-less', () => {
    expect(processResumeAnswer('approve')).toEqual({ choice: 'approve', wayless: true })
  })

  it('sends an approval with a way chosen, and any other answer, as it is', () => {
    expect(processResumeAnswer('approve', undefined, { mode: 'merge' })).toEqual({
      choice: 'approve',
    })
    expect(processResumeAnswer('request-changes')).toEqual({ choice: 'request-changes' })
    expect(processResumeAnswer('retry', 'rebase')).toEqual({ choice: 'retry', recovery: 'rebase' })
  })

  it('keeps which answer was pressed', () => {
    expect(processResumeAnswer('retry', undefined, undefined, 'retry:0')).toEqual({
      choice: 'retry',
      pressed: 'retry:0',
    })
  })
})
