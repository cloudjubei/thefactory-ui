import type { ProcessParkChoice, ProcessRun } from 'thefactory-tools/types'
import { describe, expect, it } from 'vitest'

import { parkAddedNoteCopy, processAnswerNoteReach } from './processAnswerNote'
import { ANSWER_NOTE_COPY } from './processAnswerNoteConstants'
import { RETRY_NOTE_COPY } from './processParkNoteConstants'
import { processParkAnswersView } from './processParkAnswers'

const offer = (
  choice: ProcessParkChoice['choice'],
  extra: Partial<ProcessParkChoice> = {},
): ProcessParkChoice => ({ choice, label: `${choice} label`, detail: 'd', ...extra })

const stopped = (over: Partial<ProcessRun> = {}, park: object = {}): ProcessRun =>
  ({
    id: 'r1',
    status: 'parked',
    plan: {
      steps: [
        { id: 'cook', name: 'Cook', kind: 'agent' },
        { id: 'gate', name: 'Gate', kind: 'gate' },
      ],
      loops: [],
    },
    ledger: [
      { id: 'e1', stepId: 'cook', iteration: 1, status: 'done', startedAt: 0 },
      { id: 'e2', stepId: 'gate', iteration: 1, status: 'running', startedAt: 0 },
    ],
    park: { reason: 'step-failed', stepId: 'cook', message: 'm', parkedAt: 1, ...park },
    ...over,
  }) as unknown as ProcessRun

const waiting = (ask: object, more: object = {}) =>
  stopped(
    {},
    { reason: 'step-waiting', ask: { title: 't', detail: 'd', agent: 'a', ...ask }, ...more },
  )

const reach = (run: ProcessRun, choice: ProcessParkChoice['choice'], extra = {}) =>
  processAnswerNoteReach(run)(offer(choice, extra))

describe('processAnswerNoteReach', () => {
  it('hands a note on a new try to the agent', () => {
    expect(reach(stopped(), 'retry')).toBe('agent')
    expect(reach(stopped(), 'retry', { partialProof: {} })).toBe('agent')
    expect(reach(stopped(), 'send-to-developer', { preExistingBreak: {} })).toBe('agent')
  })

  it('only keeps it where a new try runs no agent, unless a spent loop sends the work back to one', () => {
    const checks = (park: object) => {
      const run = stopped({}, { stepId: 'checks', ...park })
      run.plan.steps.push({ id: 'checks', name: 'Checks', kind: 'check' } as never)
      run.ledger.push({ ...run.ledger[0]!, id: 'e3', stepId: 'checks' })
      return run
    }
    expect(reach(checks({ reason: 'step-errored' }), 'retry')).toBe('record')
    expect(reach(checks({ reason: 'loop-exhausted', loopId: 'l1' }), 'retry')).toBe('agent')
  })

  it('keeps a note on every other answer that goes at once with the decision', () => {
    for (const choice of [
      'continue',
      'accept-with-follow-ups',
      'recapture',
      'recheck',
      'update-base',
      'send-to-code-review',
      'approve',
    ] as const) {
      expect([choice, reach(stopped(), choice)]).toEqual([choice, 'record'])
    }
  })

  it('tells a waiting agent what the host tells it: not the words beside a permission', () => {
    const blocked = waiting({ kind: 'blocker' })
    expect(reach(blocked, 'resolved')).toBe('agent')
    expect(reach(blocked, 'update-base')).toBe('agent')
    expect(reach(blocked, 'delegate')).toBe('agent')
    const asked = waiting({ kind: 'permission' })
    expect(reach(asked, 'allow')).toBe('record')
    expect(reach(asked, 'allow-site')).toBe('record')
    const several = waiting({ kind: 'permission', items: [] })
    for (const choice of ['resolved', 'allow', 'update-base'] as const) {
      expect([choice, reach(several, choice)]).toEqual([choice, 'agent'])
    }
    expect(reach(waiting({ kind: 'permission' }), 'resolved')).toBe('agent')
  })

  it('knows an agent still running hears words with resolved only when it was blocked', () => {
    const live = { stepInFlight: true }
    expect(reach(waiting({ kind: 'blocker' }, live), 'resolved')).toBe('agent')
    expect(reach(waiting({ kind: 'question' }, live), 'resolved')).toBe('record')
  })

  it('is told the agent a new try of its step, also one the budget held back before', () => {
    const refused = { reason: 'budget-spent', pending: { answersEntryId: 'e1' } }
    expect(reach(stopped({}, refused), 'retry')).toBe('agent')
  })

  it('is told the agent that resolves the base’s conflict', () => {
    expect(reach(stopped(), 'resolve-base-conflict')).toBe('agent')
  })

  it('is kept with an answer that never touches the stopped step, on a story or not', () => {
    const built = { reason: 'already-built' }
    const spent = { reason: 'questions-spent', ask: { kind: 'question' } }
    const held = { reason: 'loop-exhausted', stepId: 'gate', loopId: 'l1' }
    const carriedOn = { reason: 'budget-spent', pending: { continuesEntryId: 'e1' } }
    for (const over of [{}, { storyId: 's1' }]) {
      expect(reach(stopped(over, built), 'resolved')).toBe('record')
      expect(reach(stopped(over, built), 'continue')).toBe('record')
      expect(reach(stopped(over, spent), 'retry')).toBe('record')
      expect(reach(stopped(over, held), 'retry')).toBe('record')
      expect(reach(stopped(over, held), 'continue')).toBe('record')
      expect(reach(stopped(over, carriedOn), 'retry')).toBe('record')
      expect(reach(stopped({ ...over, ledger: [] }, { reason: 'time-spent' }), 'retry')).toBe(
        'record',
      )
    }
  })

  it('is kept where approved work could not be brought in, at no step', () => {
    for (const reason of ['integration-failed', 'waiting-on-checkout']) {
      const run = stopped({}, { reason, stepId: undefined })
      expect(reach(run, 'retry')).toBe('record')
      expect(reach(run, 'retry-when-clean')).toBe('record')
      expect(reach(run, 'abandon')).toBeUndefined()
    }
  })

  it('offers nothing on a run that is not stopped, or stopped at no step the host answers', () => {
    expect(reach(stopped({ park: undefined }), 'retry')).toBeUndefined()
    expect(
      reach(stopped({}, { reason: 'budget-spent', stepId: undefined }), 'retry'),
    ).toBeUndefined()
  })

  it('leaves answers that open their own words, their own form or end the run as they are', () => {
    for (const choice of [
      'request-changes',
      'send-to-developer',
      'accept-dropped-change',
      'more-info',
      'decline',
      'defer',
      'change-proof',
      'split-follow-up',
      'recover',
      'abandon',
      'reject',
      'close-unmerged',
    ] as const) {
      expect([choice, reach(stopped({ storyId: 's1' }), choice)]).toEqual([choice, undefined])
    }
  })
})

describe('the note beside an answer', () => {
  const run = stopped()
  const view = processParkAnswersView(
    [offer('continue'), offer('retry'), offer('recheck')],
    {
      answers: [
        { choice: 'recheck', note: 'Slowly.' },
        { choice: 'continue', label: 'Fine' },
      ],
    },
    {},
    processAnswerNoteReach(run),
  )

  it('is offered on each answer that can carry one, never on one that carries its own', () => {
    expect(view.answers.map((a) => [a.key, a.addsNote])).toEqual([
      ['recheck:0', undefined],
      ['continue:1', 'record'],
      ['retry', 'agent'],
      ['recheck', 'record'],
    ])
    expect(processParkAnswersView([offer('retry')]).answers[0]).not.toHaveProperty('addsNote')
  })

  it('asks for it in words that say where it goes, and sends it under the answer’s own name', () => {
    const copy = (key: string) => parkAddedNoteCopy(view.answers.find((a) => a.key === key)!)
    expect(copy('retry')).toEqual(RETRY_NOTE_COPY)
    expect(copy('continue:1')).toEqual({ prompt: ANSWER_NOTE_COPY.record, submitLabel: 'Fine' })
    expect(
      parkAddedNoteCopy({ offer: offer('resolved'), label: 'Sorted', addsNote: 'agent' }),
    ).toEqual({ prompt: ANSWER_NOTE_COPY.agent, submitLabel: 'Sorted' })
    expect(
      parkAddedNoteCopy({ offer: offer('retry'), label: 'Allow it', addsNote: 'record' }),
    ).toEqual({ prompt: ANSWER_NOTE_COPY.record, submitLabel: 'Allow it' })
  })
})
