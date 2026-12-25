import { describe, expect, it } from 'vitest'
import type { ProcessParkChoice } from 'thefactory-tools/types'

import { PARK_ANSWER_NOTE_LABEL } from './processParkAnswersConstants'
import type { ParkAnswersView } from './processParkAnswersTypes'
import {
  parkAnswerIsMinor,
  parkAnswerOpenedOn,
  parkAnswerReopened,
  parkAnswerSubs,
  parkAnswersHeldReasons,
  parkOwnAnswerChoice,
  processParkAnswersView,
} from './processParkAnswers'

const front = (view: ParkAnswersView) => view.answers.find((answer) => answer.leads)
const rest = (view: ParkAnswersView) => view.answers.filter((answer) => !answer.leads)

const choice = (c: ProcessParkChoice['choice'], extra: Partial<ProcessParkChoice> = {}) => ({
  choice: c,
  label: `${c} label`,
  detail: `${c} detail`,
  ...extra,
})

const turnLimit: ProcessParkChoice[] = [
  choice('update-base', { label: 'Bring in main (2 new commits) and re-check' }),
  choice('retry', { label: 'Raise the limit and try again', primary: true }),
  choice('continue'),
  choice('abandon'),
]

describe('processParkAnswersView', () => {
  it('offers a turn-limit stop’s raise as its one retry, in front', () => {
    const raise = {
      current: { limitTurns: true, maxTurns: 50 },
      suggested: { limitTurns: true, maxTurns: 100 },
    }
    const view = processParkAnswersView([
      choice('retry', { label: 'Raise the limit and try again', primary: true, turnLimit: raise }),
      choice('continue'),
      choice('abandon'),
    ])
    expect(front(view)).toMatchObject({ key: 'retry', label: 'Raise the limit and try again' })
    expect(front(view)?.offer.turnLimit).toEqual(raise)
    expect([...rest(view), ...view.minor].map((a) => a.choice)).toEqual(['continue', 'abandon'])
  })

  it('puts a manager’s retry written for the same-limit retry on the raise, at the suggested limit', () => {
    const raise = {
      current: { limitTurns: true, maxTurns: 50 },
      suggested: { limitTurns: true, maxTurns: 100 },
    }
    const view = processParkAnswersView(
      [
        choice('retry', {
          label: 'Raise the limit and try again',
          primary: true,
          turnLimit: raise,
        }),
        choice('abandon'),
      ],
      {
        answers: [{ choice: 'retry', label: 'Try again from where it stopped', why: 'w' }],
        recommendedChoice: 'retry',
      },
    )
    expect(front(view)).toMatchObject({
      key: 'retry:0',
      label: 'Raise the limit and try again',
      turnLimit: { limitTurns: true, maxTurns: 100 },
      pick: true,
    })
    expect(front(view)?.offer.turnLimit).toEqual(raise)
    expect(rest(view)).toEqual([])
  })

  it('offers the plain choices when the manager wrote none, the stop’s primary in front', () => {
    const view = processParkAnswersView(turnLimit)
    expect(view.fromManager).toBe(false)
    expect(front(view)).toMatchObject({ key: 'retry', pick: false, does: 'retry detail' })
    expect(front(view)?.note).toBeUndefined()
    expect(rest(view).map((a) => a.key)).toEqual(['update-base', 'continue'])
    expect(view.minor.map((a) => a.key)).toEqual(['abandon'])
  })

  it('keeps each way on a failed step offers as its own answer, beside trying again', () => {
    const rerun = { id: 'rerun-failed-checks', label: 'Re-run failed checks', detail: 'Run them.' }
    const anyway = { id: 'merge-anyway', label: 'Merge anyway', detail: 'Merge now.' }
    const view = processParkAnswersView([
      choice('retry', { label: 'Try again', primary: true }),
      choice('recover', { label: rerun.label, detail: rerun.detail, recovery: rerun }),
      choice('recover', { label: anyway.label, detail: anyway.detail, recovery: anyway }),
      choice('continue'),
      choice('abandon'),
    ])
    expect(front(view)?.key).toBe('retry')
    expect(rest(view).map((a) => [a.key, a.label])).toEqual([
      ['recover:rerun-failed-checks', 'Re-run failed checks'],
      ['recover:merge-anyway', 'Merge anyway'],
      ['continue', 'continue label'],
    ])
    expect(rest(view)[1]?.offer.recovery).toEqual(anyway)
  })

  it('lets a way on that tries the step again take an optional note for its agent, never one that decides a gate with its own text', () => {
    const here = { id: 'resolve-here', label: 'Resolve it here', detail: 'The agent tries again.' }
    const ask = {
      id: 'ask-developer',
      label: 'Ask Ana',
      detail: 'Post the message.',
      decidesGate: { gate: 'approval', action: 'send-reply', text: 'Ana, dev conflicts.' },
    }
    const view = processParkAnswersView([
      choice('retry', { label: 'Try again', primary: true }),
      choice('recover', { label: here.label, detail: here.detail, recovery: here }),
      choice('recover', { label: ask.label, detail: ask.detail, recovery: ask }),
      choice('abandon'),
    ])
    expect(front(view)).not.toHaveProperty('optionalNote')
    expect(rest(view).map((a) => [a.label, a.optionalNote])).toEqual([
      ['Resolve it here', PARK_ANSWER_NOTE_LABEL],
      ['Ask Ana', undefined],
    ])
    expect(view.minor[0]).not.toHaveProperty('optionalNote')
  })

  it('offers no optional note on a way on the manager already wrote the words for', () => {
    const here = { id: 'resolve-here', label: 'Resolve it here', detail: 'The agent tries again.' }
    const view = processParkAnswersView(
      [choice('retry', { primary: true }), choice('recover', { ...here, recovery: here })],
      { answers: [{ choice: 'recover', recovery: 'resolve-here', note: 'Keep both sides.' }] },
    )
    expect(front(view)?.note).toBe('Keep both sides.')
    expect(front(view)).not.toHaveProperty('optionalNote')
  })

  it('matches the manager’s answer on a way on to that way on, by its id, and keeps the others', () => {
    const rerun = { id: 'rerun-failed-checks', label: 'Re-run failed checks', detail: 'Run them.' }
    const anyway = { id: 'merge-anyway', label: 'Merge anyway', detail: 'Merge now.' }
    const view = processParkAnswersView(
      [
        choice('retry', { label: 'Try again', primary: true }),
        choice('recover', { label: rerun.label, detail: rerun.detail, recovery: rerun }),
        choice('recover', { label: anyway.label, detail: anyway.detail, recovery: anyway }),
        choice('abandon'),
      ],
      {
        recommendedChoice: 'recover',
        answers: [
          { choice: 'recover', recovery: 'merge-anyway', why: 'Its base fails the same way.' },
          { choice: 'retry', note: 'Pin the version.' },
        ],
      },
    )
    expect(front(view)).toMatchObject({
      key: 'recover:0',
      choice: 'recover',
      label: 'Merge anyway',
      does: 'Merge now.',
      pick: true,
      why: 'Its base fails the same way.',
    })
    expect(front(view)?.offer.recovery).toEqual(anyway)
    expect(rest(view).map((a) => [a.key, a.label])).toEqual([
      ['retry:1', 'Try again'],
      ['retry', 'Try again'],
      ['recover:rerun-failed-checks', 'Re-run failed checks'],
    ])
    expect(view.minor.map((a) => a.key)).toEqual(['abandon'])
  })

  it('drops the manager’s answer on a way on the stop does not offer', () => {
    const anyway = { id: 'merge-anyway', label: 'Merge anyway', detail: 'Merge now.' }
    const view = processParkAnswersView(
      [choice('retry', { primary: true }), choice('recover', { ...anyway, recovery: anyway })],
      { answers: [{ choice: 'recover', recovery: 'skip-review' }] },
    )
    expect(view.fromManager).toBe(false)
    expect(front(view)?.key).toBe('retry')
    expect(rest(view).map((a) => a.key)).toEqual(['recover:merge-anyway'])
  })

  it('leads with the manager’s pick and its words, and keeps every choice it did not answer with', () => {
    const view = processParkAnswersView(turnLimit, {
      recommendedChoice: 'update-base',
      answers: [
        {
          choice: 'update-base',
          note: 'main has the fix; carry on.',
          why: 'It was stuck on that.',
        },
        { choice: 'retry', why: 'Not alone.' },
      ],
    })
    expect(view.fromManager).toBe(true)
    expect(front(view)).toMatchObject({
      key: 'update-base:0',
      label: 'Bring in main (2 new commits) and re-check',
      note: 'main has the fix; carry on.',
      noteLabel: 'Note for the agent',
      why: 'It was stuck on that.',
      pick: true,
    })
    expect(rest(view).map((a) => [a.key, a.pick])).toEqual([
      ['retry:1', false],
      ['update-base', false],
      ['continue', false],
    ])
    expect(view.minor.map((a) => a.key)).toEqual(['abandon'])
  })

  it('marks no pick when the manager recommends none, and leads with its first answer', () => {
    const view = processParkAnswersView(turnLimit, {
      answers: [{ choice: 'retry', note: 'Try the other API.' }, { choice: 'update-base' }],
    })
    expect(front(view)).toMatchObject({ key: 'retry:0', pick: false })
    expect([...rest(view), ...view.minor].some((a) => a.pick)).toBe(false)
  })

  it('drops an answer on a choice the stop does not offer', () => {
    const view = processParkAnswersView(turnLimit, {
      answers: [{ choice: 'approve', note: 'Ship it.' }],
    })
    expect(view.fromManager).toBe(false)
    expect(front(view)?.key).toBe('retry')
  })

  it('keeps two answers on one choice apart by their own labels', () => {
    const waiting = [choice('more-info', { primary: true }), choice('delegate'), choice('abandon')]
    const view = processParkAnswersView(waiting, {
      recommendedChoice: 'delegate',
      answers: [
        { choice: 'delegate', label: 'Hand the merge to another agent', note: 'Finish the merge.' },
        { choice: 'more-info', label: 'Regenerate the schema', note: 'Run the generator.' },
        { choice: 'more-info', label: 'Skip the schema', note: 'Leave it for now.' },
      ],
    })
    expect(front(view)).toMatchObject({
      label: 'Hand the merge to another agent',
      noteLabel: 'Brief for the agent',
    })
    expect(rest(view).map((a) => [a.key, a.label, a.noteLabel])).toEqual([
      ['more-info:1', 'Regenerate the schema', 'Answer for the agent'],
      ['more-info:2', 'Skip the schema', 'Answer for the agent'],
      ['more-info', 'more-info label', undefined],
      ['delegate', 'delegate label', undefined],
    ])
  })

  it('makes carrying on a normal answer after the manager’s own, wherever the stop lists it', () => {
    const view = processParkAnswersView(
      [
        choice('continue'),
        choice('retry', { primary: true }),
        choice('update-base'),
        choice('abandon'),
      ],
      {
        recommendedChoice: 'update-base',
        answers: [{ choice: 'update-base', why: 'main has it.' }],
      },
    )
    expect(front(view)?.key).toBe('update-base:0')
    expect(rest(view).map((a) => a.key)).toEqual(['retry', 'continue'])
    expect(view.minor.map((a) => a.key)).toEqual(['abandon'])
  })

  it('never leads with carrying on the stop lists first unless it is picked', () => {
    const view = processParkAnswersView([choice('continue'), choice('retry'), choice('abandon')])
    expect(front(view)?.key).toBe('retry')
    expect(rest(view).map((a) => a.key)).toEqual(['continue'])
  })

  it('leads with carrying on when the manager picked it', () => {
    const view = processParkAnswersView(turnLimit, {
      recommendedChoice: 'continue',
      answers: [{ choice: 'continue', why: 'It is done.' }],
    })
    expect(front(view)?.key).toBe('continue:0')
    expect(view.minor.map((a) => a.key)).toEqual(['abandon'])
  })

  it('asks before an ending and carries the stop’s own offer', () => {
    const offer = choice('retry', {
      primary: true,
      turnLimit: {
        current: { limitTurns: true, maxTurns: 100 },
        suggested: { limitTurns: true, maxTurns: 200 },
      },
    })
    const view = processParkAnswersView([offer, choice('abandon')])
    expect(front(view)?.offer).toBe(offer)
    expect(view.minor[0].confirm?.label).toBe('Stop the run')
  })

  it('has nothing in front when the stop offers nothing', () => {
    expect(processParkAnswersView([])).toEqual({
      answers: [],
      minor: [],
      fromManager: false,
    })
  })
})

describe('processParkAnswersView — a held answer', () => {
  const reason = 'Approve is held: it would stop on the conflict with dev.'
  const signOff: ProcessParkChoice[] = [
    choice('approve', { primary: true }),
    choice('update-base', { label: 'Bring in dev and re-check' }),
    choice('request-changes'),
    choice('reject'),
  ]

  it('marks the held answer with its reason and leaves the others as they are', () => {
    const view = processParkAnswersView(signOff, undefined, { approve: reason })
    const approve = [front(view), ...rest(view)].find((a) => a?.choice === 'approve')
    expect(approve).toMatchObject({ held: true, heldReason: reason })
    expect(rest(view).find((a) => a.choice === 'request-changes')?.held).toBeUndefined()
  })

  it('never leads with a held primary: the next answer goes in front', () => {
    const view = processParkAnswersView(signOff, undefined, { approve: reason })
    expect(front(view)?.choice).toBe('update-base')
    expect(rest(view).map((a) => a.choice)).toEqual(['approve', 'request-changes'])
  })

  it('never leads with a held manager pick', () => {
    const view = processParkAnswersView(
      signOff,
      {
        answers: [
          { choice: 'approve', label: 'Approve it' },
          { choice: 'update-base', label: 'Bring in dev and re-check' },
        ],
        recommendedChoice: 'approve',
      },
      { approve: reason },
    )
    expect(front(view)?.choice).toBe('update-base')
    expect(front(view)?.held).toBeUndefined()
    expect(rest(view)[0]).toMatchObject({ choice: 'approve', held: true })
  })

  it('leaves nothing in front when every answer is held', () => {
    const view = processParkAnswersView([choice('approve', { primary: true })], undefined, {
      approve: reason,
    })
    expect(front(view)).toBeUndefined()
    expect(rest(view)).toEqual([expect.objectContaining({ choice: 'approve', held: true })])
  })

  it('holds nothing without holds', () => {
    const view = processParkAnswersView(signOff)
    expect(front(view)?.choice).toBe('approve')
    expect([front(view), ...rest(view), ...view.minor].some((a) => a?.held)).toBe(false)
  })
})

describe('parkAnswersHeldReasons', () => {
  it('says each held quiet answer’s reason once; a held button says its own', () => {
    const view = processParkAnswersView(
      [
        choice('update-base', { primary: true }),
        choice('approve'),
        choice('abandon'),
        choice('close-unmerged'),
        choice('reject'),
      ],
      undefined,
      { approve: 'held A', abandon: 'held B', 'close-unmerged': 'held B', reject: 'held C' },
    )
    expect(parkAnswersHeldReasons(view)).toEqual(['held B', 'held C'])
  })

  it('says none when nothing is held', () => {
    expect(parkAnswersHeldReasons(processParkAnswersView([choice('approve')]))).toEqual([])
  })
})

describe('parkOwnAnswerChoice', () => {
  it('answers a waiting agent with more info before anything else', () => {
    expect(parkOwnAnswerChoice([choice('retry'), choice('more-info')])).toBe('more-info')
  })

  it('sends words with a request for changes at a gate', () => {
    expect(parkOwnAnswerChoice([choice('approve'), choice('request-changes')])).toBe(
      'request-changes',
    )
  })

  it('tries again with the words when that is all that takes them', () => {
    expect(parkOwnAnswerChoice(turnLimit)).toBe('retry')
  })

  it('offers none where no choice takes words', () => {
    expect(parkOwnAnswerChoice([choice('continue'), choice('abandon')])).toBeUndefined()
  })
})

const brk = {
  source: 'checks' as const,
  checks: ['Unit tests'],
  files: ['Tests/A.swift'],
  baseRef: 'main',
  headline: 'Tests/A.swift:1: error',
}

describe('parkAnswerIsMinor', () => {
  it('keeps the endings quiet, and carrying on a normal answer', () => {
    for (const c of ['abandon', 'reject', 'close-unmerged'] as const) {
      expect(parkAnswerIsMinor(choice(c))).toBe(true)
    }
    expect(parkAnswerIsMinor(choice('continue'))).toBe(false)
    expect(parkAnswerIsMinor(choice('retry'))).toBe(false)
  })

  it('keeps a break’s leaving-out a button, while its stop stays a quiet link', () => {
    expect(parkAnswerIsMinor(choice('continue', { preExistingBreak: brk }))).toBe(false)
    expect(parkAnswerIsMinor(choice('abandon', { preExistingBreak: brk }))).toBe(true)
    expect(parkAnswerIsMinor(choice('send-to-developer', { preExistingBreak: brk }))).toBe(false)
  })
})

describe('processParkAnswersView at a break already at the base', () => {
  it('leads with the repair, offers leaving it out beside it, and asks before it stops', () => {
    const view = processParkAnswersView([
      choice('send-to-developer', { primary: true, preExistingBreak: brk }),
      choice('continue', { preExistingBreak: brk }),
      choice('abandon', { label: 'Stop', preExistingBreak: brk }),
    ])
    expect(front(view)?.choice).toBe('send-to-developer')
    expect(rest(view).map((a) => a.choice)).toEqual(['continue'])
    expect(view.minor.map((a) => [a.choice, a.label, !!a.confirm])).toEqual([
      ['abandon', 'Stop', true],
    ])
  })
})

describe('processParkAnswersView — a reworded answer and the stop’s own', () => {
  const codeReview: ProcessParkChoice[] = [
    choice('recapture', { label: 'Capture the proof again', primary: true }),
    choice('retry', { label: 'Try again' }),
    choice('continue', { label: 'Accept without filing the follow-ups' }),
    choice('accept-with-follow-ups', { label: 'Accept with follow-ups filed' }),
    choice('abandon', { label: 'Stop here' }),
    choice('close-unmerged', { label: 'Close without merging' }),
  ]
  const manager = {
    recommendedChoice: 'continue' as const,
    answers: [
      { choice: 'continue' as const, label: 'Go on with the chart still unshown' },
      { choice: 'recapture' as const, label: 'Capture it with sample orders' },
      {
        choice: 'accept-with-follow-ups' as const,
        label: 'Go on and list the loose ends',
      },
    ],
  }

  it('says what the stop calls each reworded answer, and lists one answer per choice', () => {
    const view = processParkAnswersView(codeReview, manager)
    expect([front(view)!, ...rest(view), ...view.minor].map((a) => [a.label, a.stopLabel])).toEqual(
      [
        ['Go on with the chart still unshown', 'Accept without filing the follow-ups'],
        ['Capture it with sample orders', 'Capture the proof again'],
        ['Go on and list the loose ends', 'Accept with follow-ups filed'],
        ['Try again', undefined],
        ['Stop here', undefined],
        ['Close without merging', undefined],
      ],
    )
  })

  it('keeps the stop’s own accept beside one that carries a note', () => {
    const view = processParkAnswersView(codeReview, {
      answers: [{ choice: 'continue', label: 'Carry on, saying why', note: 'The gap is known.' }],
    })
    expect(front(view)).toMatchObject({ key: 'continue:0', note: 'The gap is known.' })
    const own = rest(view).find((a) => a.key === 'continue')
    expect(own).toMatchObject({ label: 'Accept without filing the follow-ups' })
    expect(own).not.toHaveProperty('stopLabel')
  })

  it('says the stop’s own answer goes without the note when both are named the same', () => {
    const view = processParkAnswersView(codeReview, {
      answers: [
        { choice: 'retry', note: 'Open the orders page first.' },
        { choice: 'continue', label: 'Go on, saying why', note: 'The gap is known.' },
      ],
    })
    expect(view.answers.map((a) => [a.key, a.label, a.stopLabel, a.withoutNote])).toEqual([
      ['retry:0', 'Try again', undefined, undefined],
      ['continue:1', 'Go on, saying why', 'Accept without filing the follow-ups', undefined],
      ['recapture', 'Capture the proof again', undefined, undefined],
      ['retry', 'Try again', undefined, 'Without the note'],
      ['accept-with-follow-ups', 'Accept with follow-ups filed', undefined, undefined],
      ['continue', 'Accept without filing the follow-ups', undefined, undefined],
    ])
  })

  it('lets one answer without a note stand for the choice another answers with one', () => {
    const view = processParkAnswersView(codeReview, {
      answers: [
        { choice: 'retry', label: 'Try the other screen', note: 'Use the filled-in one.' },
        { choice: 'retry', label: 'Just run it again' },
      ],
    })
    const retries = [front(view)!, ...rest(view)].filter((a) => a.choice === 'retry')
    expect(retries.map((a) => a.key)).toEqual(['retry:0', 'retry:1'])
  })

  it('lists two manager answers that send the same thing once, the first', () => {
    const view = processParkAnswersView(codeReview, {
      answers: [
        { choice: 'continue', label: 'Carry on' },
        { choice: 'continue', label: 'Accept the gap' },
      ],
    })
    const accepts = [front(view)!, ...rest(view)].filter((a) => a.choice === 'continue')
    expect(accepts.map((a) => a.label)).toEqual(['Carry on'])
  })

  it('names the way on a reworded one takes, by its id, and holds it as the stop does', () => {
    const rerun = { id: 'rerun', label: 'Re-run failed checks', detail: 'Run them.' }
    const anyway = { id: 'anyway', label: 'Merge anyway', detail: 'Merge now.' }
    const view = processParkAnswersView(
      [
        choice('recover', { label: rerun.label, recovery: rerun }),
        choice('recover', { label: anyway.label, recovery: anyway }),
        choice('continue', { label: 'Accept and carry on' }),
      ],
      {
        answers: [
          { choice: 'recover', recovery: 'anyway', label: 'Merge it as it is' },
          { choice: 'continue', label: 'Go on without it' },
        ],
      },
      { continue: 'Held: a check still fails.' },
    )
    expect(front(view)).toMatchObject({ label: 'Merge it as it is', stopLabel: 'Merge anyway' })
    expect(rest(view).map((a) => [a.label, a.stopLabel, a.held])).toEqual([
      ['Go on without it', 'Accept and carry on', true],
      ['Re-run failed checks', undefined, undefined],
    ])
  })

  it('says nothing under an answer in the stop’s own words, or a raise the card already names so', () => {
    const raise = {
      current: { limitTurns: true, maxTurns: 50 },
      suggested: { limitTurns: true, maxTurns: 100 },
    }
    const view = processParkAnswersView(
      [
        choice('retry', { label: 'Raise the limit and try again', turnLimit: raise }),
        choice('continue', { label: 'Accept and carry on' }),
      ],
      {
        answers: [
          { choice: 'retry', label: 'Raise it to 80 turns', turnLimit: raise.suggested },
          { choice: 'continue', label: 'Accept and carry on' },
        ],
      },
    )
    expect([front(view)!, ...rest(view)].map((a) => [a.key, a.stopLabel])).toEqual([
      ['retry:0', undefined],
      ['continue:1', undefined],
    ])
  })
})

describe('processParkAnswersView — each answer its own button', () => {
  const stop: ProcessParkChoice[] = [
    choice('continue'),
    choice('retry', { primary: true }),
    choice('update-base'),
    choice('abandon'),
  ]

  it('lists the manager’s pick first, then its other answers, then the stop’s own, accepting last', () => {
    const view = processParkAnswersView(stop, {
      recommendedChoice: 'update-base',
      answers: [
        { choice: 'retry', label: 'Again, slower' },
        { choice: 'update-base', label: 'Take main' },
      ],
    })
    expect(view.answers.map((a) => [a.key, a.leads ?? false])).toEqual([
      ['update-base:1', true],
      ['retry:0', false],
      ['continue', false],
    ])
    expect(view.minor.map((a) => a.key)).toEqual(['abandon'])
  })

  it('lists a held pick first, and puts the next answer forward', () => {
    const view = processParkAnswersView(
      stop,
      {
        recommendedChoice: 'update-base',
        answers: [{ choice: 'retry' }, { choice: 'update-base' }],
      },
      { 'update-base': 'Held: main is moving.' },
    )
    expect(view.answers.map((a) => [a.key, a.held ?? false, a.leads ?? false])).toEqual([
      ['update-base:1', true, false],
      ['retry:0', false, true],
      ['continue', false, false],
    ])
  })

  it('puts the stop’s primary choice first when no manager answered', () => {
    expect(processParkAnswersView(stop).answers.map((a) => a.key)).toEqual([
      'retry',
      'update-base',
      'continue',
    ])
  })

  it('has no button when the stop only ends the run', () => {
    const view = processParkAnswersView([choice('abandon'), choice('close-unmerged')])
    expect(view.answers).toEqual([])
    expect(view.minor.map((a) => a.key)).toEqual(['abandon', 'close-unmerged'])
  })
})

describe('parkAnswerSubs', () => {
  it('says what the stop calls a renamed answer and, beside its twin with a note, that it has none', () => {
    const view = processParkAnswersView([choice('retry', { label: 'Try again' })], {
      answers: [
        { choice: 'retry', label: 'Print it slower', note: 'One page first.' },
        { choice: 'retry', label: 'Print it slower' },
      ],
    })
    expect(view.answers.map(parkAnswerSubs)).toEqual([
      ['Try again'],
      ['Try again', 'Without the note'],
    ])
    expect(processParkAnswersView([choice('retry')]).answers.map(parkAnswerSubs)).toEqual([[]])
  })
})

describe('parkAnswerReopened', () => {
  const view = processParkAnswersView([choice('approve', { noteOptional: true })], {
    answers: [{ choice: 'approve', note: 'Before noon.' }],
  })

  it('opens the words an answer carries as they are, or the person’s own', () => {
    expect(parkAnswerReopened(view, { key: 'approve:0', note: 'Before noon.' })).toEqual({
      key: 'approve:0',
      as: 'words',
      draft: 'Before noon.',
      on: 'approve',
    })
    expect(parkAnswerReopened(view, { key: 'approve:0', note: 'After noon.' })?.as).toBe('edit')
    expect(parkAnswerReopened(view, { key: 'approve:0' })).toEqual({
      key: 'approve:0',
      as: 'edit',
      draft: '',
      on: 'approve',
    })
  })

  it('opens a note that was added, and nothing where none was', () => {
    expect(parkAnswerReopened(view, { key: 'approve', note: 'Quickly.' })).toEqual({
      key: 'approve',
      as: 'add',
      draft: 'Quickly.',
      on: 'approve',
    })
    expect(parkAnswerReopened(view, { key: 'approve' })).toBeUndefined()
  })

  it('opens nothing for an answer no longer offered, or when nothing was kept', () => {
    expect(parkAnswerReopened(view, { key: 'approve:3', note: 'x' })).toBeUndefined()
    expect(parkAnswerReopened(view, undefined)).toBeUndefined()
  })
})

describe('parkAnswerOpenedOn', () => {
  const way = choice('recover', { recovery: { id: 'here', label: 'Here', detail: 'd' } })
  const opened = {
    key: 'recover:here',
    as: 'add' as const,
    draft: 'Keep both.',
    on: 'recover:here',
  }

  it('stays on its row, and follows its choice when the manager’s answers come in', () => {
    expect(parkAnswerOpenedOn(processParkAnswersView([way]), opened)).toBe(opened)
    const managed = (note?: string) =>
      processParkAnswersView([way], {
        answers: [
          { choice: 'recover', recovery: 'here', label: 'Do it here', ...(note ? { note } : {}) },
        ],
      })
    expect(parkAnswerOpenedOn(managed(), opened)).toMatchObject({ key: 'recover:0', as: 'add' })
    expect(parkAnswerOpenedOn({ answers: [managed('Theirs').answers[0]!] }, opened)).toMatchObject({
      key: 'recover:0',
      as: 'edit',
      draft: 'Keep both.',
    })
  })

  it('goes with its own way when another one took its place in the list', () => {
    const base = choice('recover', { recovery: { id: 'base', label: 'Base', detail: 'd' } })
    const listed = (...ids: string[]) =>
      processParkAnswersView([way, base], {
        answers: ids.map((id) => ({ choice: 'recover', recovery: id, label: `Do ${id}` })),
      })
    const first = { ...opened, key: 'recover:0' }
    expect(parkAnswerOpenedOn(listed('here', 'base'), first)).toBe(first)
    expect(parkAnswerOpenedOn(listed('base', 'here'), first)).toMatchObject({ key: 'recover:1' })
  })

  it('is on nothing once its choice is no longer offered', () => {
    expect(parkAnswerOpenedOn(processParkAnswersView([choice('retry')]), opened)).toBeUndefined()
    expect(parkAnswerOpenedOn(processParkAnswersView([way]), undefined)).toBeUndefined()
  })
})
