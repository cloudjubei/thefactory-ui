import { describe, expect, it } from 'vitest'
import type { ProcessParkChoice } from 'thefactory-tools/types'

import { PARK_ANSWER_NOTE_LABEL } from './processParkAnswersConstants'
import {
  parkAnswerIsMinor,
  parkAnswersHeldReasons,
  parkOwnAnswerChoice,
  processParkAnswersView,
} from './processParkAnswers'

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
    expect(view.lead).toMatchObject({ key: 'retry', label: 'Raise the limit and try again' })
    expect(view.lead?.offer.turnLimit).toEqual(raise)
    expect([...view.others, ...view.minor].map((a) => a.choice)).toEqual(['continue', 'abandon'])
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
    expect(view.lead).toMatchObject({
      key: 'retry:0',
      label: 'Raise the limit and try again',
      turnLimit: { limitTurns: true, maxTurns: 100 },
      pick: true,
    })
    expect(view.lead?.offer.turnLimit).toEqual(raise)
    expect(view.others).toEqual([])
  })

  it('offers the plain choices when the manager wrote none, the stop’s primary in front', () => {
    const view = processParkAnswersView(turnLimit)
    expect(view.fromManager).toBe(false)
    expect(view.lead).toMatchObject({ key: 'retry', pick: false, does: 'retry detail' })
    expect(view.lead?.note).toBeUndefined()
    expect(view.others.map((a) => a.key)).toEqual(['update-base', 'continue'])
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
    expect(view.lead?.key).toBe('retry')
    expect(view.others.map((a) => [a.key, a.label])).toEqual([
      ['recover:rerun-failed-checks', 'Re-run failed checks'],
      ['recover:merge-anyway', 'Merge anyway'],
      ['continue', 'continue label'],
    ])
    expect(view.others[1]?.offer.recovery).toEqual(anyway)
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
    expect(view.lead).not.toHaveProperty('optionalNote')
    expect(view.others.map((a) => [a.label, a.optionalNote])).toEqual([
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
    expect(view.lead?.note).toBe('Keep both sides.')
    expect(view.lead).not.toHaveProperty('optionalNote')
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
    expect(view.lead).toMatchObject({
      key: 'recover:0',
      choice: 'recover',
      label: 'Merge anyway',
      does: 'Merge now.',
      pick: true,
      why: 'Its base fails the same way.',
    })
    expect(view.lead?.offer.recovery).toEqual(anyway)
    expect(view.others.map((a) => [a.key, a.label])).toEqual([
      ['retry:1', 'Try again'],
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
    expect(view.lead?.key).toBe('retry')
    expect(view.others.map((a) => a.key)).toEqual(['recover:merge-anyway'])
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
    expect(view.lead).toMatchObject({
      key: 'update-base:0',
      label: 'Bring in main (2 new commits) and re-check',
      note: 'main has the fix; carry on.',
      noteLabel: 'Note for the agent',
      why: 'It was stuck on that.',
      pick: true,
    })
    expect(view.others.map((a) => [a.key, a.pick])).toEqual([
      ['retry:1', false],
      ['continue', false],
    ])
    expect(view.minor.map((a) => a.key)).toEqual(['abandon'])
  })

  it('marks no pick when the manager recommends none, and leads with its first answer', () => {
    const view = processParkAnswersView(turnLimit, {
      answers: [{ choice: 'retry', note: 'Try the other API.' }, { choice: 'update-base' }],
    })
    expect(view.lead).toMatchObject({ key: 'retry:0', pick: false })
    expect([...view.others, ...view.minor].some((a) => a.pick)).toBe(false)
  })

  it('puts the answer the person picked in front', () => {
    const view = processParkAnswersView(
      turnLimit,
      {
        recommendedChoice: 'update-base',
        answers: [{ choice: 'update-base' }, { choice: 'retry' }],
      },
      'retry:1',
    )
    expect(view.lead?.key).toBe('retry:1')
    expect(view.others.map((a) => a.key)).toEqual(['update-base:0', 'continue'])
  })

  it('drops an answer on a choice the stop does not offer', () => {
    const view = processParkAnswersView(turnLimit, {
      answers: [{ choice: 'approve', note: 'Ship it.' }],
    })
    expect(view.fromManager).toBe(false)
    expect(view.lead?.key).toBe('retry')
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
    expect(view.lead).toMatchObject({
      label: 'Hand the merge to another agent',
      noteLabel: 'Brief for the agent',
    })
    expect(view.others.map((a) => [a.key, a.label, a.noteLabel])).toEqual([
      ['more-info:1', 'Regenerate the schema', 'Answer for the agent'],
      ['more-info:2', 'Skip the schema', 'Answer for the agent'],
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
    expect(view.lead?.key).toBe('update-base:0')
    expect(view.others.map((a) => a.key)).toEqual(['retry', 'continue'])
    expect(view.minor.map((a) => a.key)).toEqual(['abandon'])
  })

  it('never leads with carrying on the stop lists first unless it is picked', () => {
    const view = processParkAnswersView([choice('continue'), choice('retry'), choice('abandon')])
    expect(view.lead?.key).toBe('retry')
    expect(view.others.map((a) => a.key)).toEqual(['continue'])
  })

  it('leads with carrying on when the manager picked it', () => {
    const view = processParkAnswersView(turnLimit, {
      recommendedChoice: 'continue',
      answers: [{ choice: 'continue', why: 'It is done.' }],
    })
    expect(view.lead?.key).toBe('continue:0')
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
    expect(view.lead?.offer).toBe(offer)
    expect(view.minor[0].confirm?.label).toBe('Stop the run')
  })

  it('has nothing in front when the stop offers nothing', () => {
    expect(processParkAnswersView([])).toEqual({
      lead: undefined,
      others: [],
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
    const view = processParkAnswersView(signOff, undefined, undefined, { approve: reason })
    const approve = [view.lead, ...view.others].find((a) => a?.choice === 'approve')
    expect(approve).toMatchObject({ held: true, heldReason: reason })
    expect(view.others.find((a) => a.choice === 'request-changes')?.held).toBeUndefined()
  })

  it('never leads with a held primary: the next answer goes in front', () => {
    const view = processParkAnswersView(signOff, undefined, undefined, { approve: reason })
    expect(view.lead?.choice).toBe('update-base')
    expect(view.others.map((a) => a.choice)).toEqual(['approve', 'request-changes'])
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
      undefined,
      { approve: reason },
    )
    expect(view.lead?.choice).toBe('update-base')
    expect(view.lead?.held).toBeUndefined()
    expect(view.others[0]).toMatchObject({ choice: 'approve', held: true })
  })

  it('never puts a held answer the person picked in front', () => {
    const view = processParkAnswersView(signOff, undefined, 'approve', { approve: reason })
    expect(view.lead?.choice).toBe('update-base')
  })

  it('leaves nothing in front when every answer is held', () => {
    const view = processParkAnswersView(
      [choice('approve', { primary: true })],
      undefined,
      undefined,
      {
        approve: reason,
      },
    )
    expect(view.lead).toBeUndefined()
    expect(view.others).toEqual([expect.objectContaining({ choice: 'approve', held: true })])
  })

  it('holds nothing without holds', () => {
    const view = processParkAnswersView(signOff)
    expect(view.lead?.choice).toBe('approve')
    expect([view.lead, ...view.others, ...view.minor].some((a) => a?.held)).toBe(false)
  })
})

describe('parkAnswersHeldReasons', () => {
  it('says each held answer’s reason once, in order', () => {
    const view = processParkAnswersView(
      [
        choice('update-base', { primary: true }),
        choice('approve'),
        choice('continue'),
        choice('reject'),
      ],
      undefined,
      undefined,
      { approve: 'held A', continue: 'held A', reject: 'held B' },
    )
    expect(parkAnswersHeldReasons(view)).toEqual(['held A', 'held B'])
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

  it('sends words with the answer the person picked, an accept included (SHORTBACKS 5)', () => {
    const offered = [choice('retry'), choice('continue'), choice('abandon')]
    expect(parkOwnAnswerChoice(offered, 'continue')).toBe('continue')
  })

  it('never sends words with an ending the person picked, or a choice not offered', () => {
    const offered = [choice('retry'), choice('continue'), choice('abandon')]
    expect(parkOwnAnswerChoice(offered, 'abandon')).toBe('retry')
    expect(parkOwnAnswerChoice(offered, 'approve')).toBe('retry')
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
    expect(view.lead?.choice).toBe('send-to-developer')
    expect(view.others.map((a) => a.choice)).toEqual(['continue'])
    expect(view.minor.map((a) => [a.choice, a.label, !!a.confirm])).toEqual([
      ['abandon', 'Stop', true],
    ])
  })
})

describe('processParkAnswersView — the manager’s accept beside the plain one (SHORTBACKS 5)', () => {
  const offered: ProcessParkChoice[] = [
    { choice: 'retry', label: 'Try again', detail: 'Run it again.' },
    { choice: 'continue', label: 'Accept and carry on', detail: 'Move on.' },
  ]

  it('keeps the plain accept when the manager answered it in its own words', () => {
    const view = processParkAnswersView(offered, {
      answers: [{ choice: 'continue', label: 'Continue after the Loom and stills are filed' }],
      recommendedChoice: 'continue',
    })
    expect(view.lead?.label).toBe('Continue after the Loom and stills are filed')
    expect(view.others.map((a) => a.label)).toContain('Accept and carry on')
  })

  it('shows one accept when the manager used the plain words', () => {
    const view = processParkAnswersView(offered, {
      answers: [{ choice: 'continue', label: 'Accept and carry on' }],
    })
    const labels = [view.lead, ...view.others, ...view.minor].map((a) => a?.label)
    expect(labels.filter((l) => l === 'Accept and carry on')).toHaveLength(1)
  })
})
