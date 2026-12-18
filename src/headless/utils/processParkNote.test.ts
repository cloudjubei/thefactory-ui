import { describe, expect, it } from 'vitest'
import { PROCESS_NOTE_MAX_CHARS } from 'thefactory-tools/constants'
import type { ProcessParkAction, ProcessParkChoice } from 'thefactory-tools/types'

import {
  choiceTakesNote,
  parkAnswerOpensNote,
  parkNoteCopy,
  parkNoteLimit,
  parkNoteRequired,
  parkNoteToSend,
  requestProofChoices,
  toggleRequestedProof,
  waitingNoteCopy,
  addAnswerFiles,
  answerTakesFiles,
  parkRecoveryDraft,
  parkDetailForNote,
} from './processParkNote'
import { LIVE_CHECK_SEND_NOTE_COPY } from './liveCheckWatchConstants'
import {
  ACCEPT_DROPPED_NOTE_COPY,
  DECLINE_NOTE_COPY,
  DEFER_NOTE_COPY,
  PARK_NOTE_COPY,
  PARK_NOTE_COUNTER_FROM,
  REQUEST_PROOF_CHOICES,
  TRY_IT_PROOF_KIND,
  RETRY_NOTE_COPY,
  RETRY_OPTIONAL_NOTE_COPY,
  SEND_TO_DEVELOPER_NOTE_COPY,
  SEND_TO_DEVELOPER_UNCHECKED_NOTE_COPY,
} from './processParkNoteConstants'

const EVERY_CHOICE: ProcessParkAction[] = [
  'continue',
  'retry',
  'abandon',
  'approve',
  'request-changes',
  'reject',
  'allow',
  'resolved',
  'more-info',
  'send-to-developer',
  'accept-dropped-change',
  'delegate',
  'decline',
  'defer',
]
const NOTED: ProcessParkAction[] = [
  'request-changes',
  'more-info',
  'send-to-developer',
  'accept-dropped-change',
  'decline',
  'defer',
]

describe('choiceTakesNote', () => {
  it('asks for a note when changes are requested, a waiting agent is told more, work goes back to the developer, or a dropped change is accepted', () => {
    expect(EVERY_CHOICE.filter(choiceTakesNote)).toEqual(NOTED)
  })

  it('lets every other choice act at once', () => {
    for (const choice of EVERY_CHOICE.filter((c) => !NOTED.includes(c))) {
      expect(choiceTakesNote(choice)).toBe(false)
    }
  })
})

describe('parkNoteCopy', () => {
  it('asks what the developer should do when the checks send work back to it', () => {
    expect(parkNoteCopy('send-to-developer')).toBe(SEND_TO_DEVELOPER_NOTE_COPY)
    expect(SEND_TO_DEVELOPER_NOTE_COPY).toEqual({
      prompt: 'What should the developer do? Optional — the checks’ findings go with it.',
      submitLabel: 'Send back',
    })
  })

  it('asks what the developer should change when a proving step that could not check sends work to it', () => {
    expect(parkNoteCopy('send-to-developer', { noteRequired: true })).toBe(
      SEND_TO_DEVELOPER_UNCHECKED_NOTE_COPY,
    )
    expect(SEND_TO_DEVELOPER_UNCHECKED_NOTE_COPY).toEqual({
      prompt: 'What should the developer change? Why it could not check goes with it.',
      submitLabel: 'Send to the developer',
    })
  })

  it('keeps the checks’ words when the send-back needs no note', () => {
    expect(parkNoteCopy('send-to-developer', {})).toBe(SEND_TO_DEVELOPER_NOTE_COPY)
  })

  it('keeps each other choice’s words whatever the stop says of its note', () => {
    expect(parkNoteCopy('retry', { noteRequired: true })).toBe(RETRY_NOTE_COPY)
  })

  it('says the note is optional when trying again after a stop the step judged', () => {
    expect(parkNoteCopy('retry', { noteOptional: true })).toBe(RETRY_OPTIONAL_NOTE_COPY)
    expect(RETRY_OPTIONAL_NOTE_COPY).toEqual({
      prompt:
        'What should the agent do differently this time? Optional — why the step stopped goes to it either way.',
      submitLabel: 'Try again',
    })
  })

  it('asks what to do differently when a step is tried again with a note', () => {
    expect(parkNoteCopy('retry')).toBe(RETRY_NOTE_COPY)
    expect(RETRY_NOTE_COPY.submitLabel).toBe('Try again')
  })

  it('keeps the gate’s words for a request for changes', () => {
    expect(parkNoteCopy('request-changes')).toBe(PARK_NOTE_COPY)
  })

  it('asks why when a permission is declined or a blocked feature is deferred, sending under the choice’s own name', () => {
    expect(parkNoteCopy('decline')).toBe(DECLINE_NOTE_COPY)
    expect(parkNoteCopy('defer', { noteRequired: true })).toBe(DEFER_NOTE_COPY)
    expect(DECLINE_NOTE_COPY.submitLabel).toBe('Decline')
    expect(DEFER_NOTE_COPY.submitLabel).toBe('Defer')
    expect(DECLINE_NOTE_COPY.prompt).not.toBe(DEFER_NOTE_COPY.prompt)
  })

  it('asks why dropping a change was right when it is accepted', () => {
    expect(parkNoteCopy('accept-dropped-change')).toBe(ACCEPT_DROPPED_NOTE_COPY)
    expect(ACCEPT_DROPPED_NOTE_COPY).toEqual({
      prompt: 'Why was dropping it right?',
      submitLabel: 'Accept',
    })
  })
})

describe('parkNoteRequired', () => {
  it('will not send "more info", an answer, an accepted dropped change, a decline or a defer blank — the words are the answer', () => {
    expect(EVERY_CHOICE.filter((c) => parkNoteRequired(c))).toEqual([
      'more-info',
      'accept-dropped-change',
      'decline',
      'defer',
    ])
  })

  it('will not send an answer blank that the stop says needs a note', () => {
    expect(parkNoteRequired('send-to-developer', { noteRequired: true })).toBe(true)
  })

  it('sends the checks’ send-back without a note, as the stop offers it', () => {
    expect(parkNoteRequired('send-to-developer', {})).toBe(false)
  })

  it('sends a retry whose note the stop makes optional without one', () => {
    const offer: ProcessParkChoice = {
      choice: 'retry',
      label: 'Try again',
      detail: 'Run this step again.',
      noteOptional: true,
    }
    expect(parkNoteRequired('retry', offer)).toBe(false)
  })
})

describe('waitingNoteCopy', () => {
  it('asks for an answer to a question', () => {
    expect(waitingNoteCopy('question')).toEqual({
      prompt: 'Your answer',
      submitLabel: 'Send answer',
    })
  })

  it('asks what the agent should know otherwise', () => {
    for (const kind of ['permission', 'blocker'] as const) {
      expect(waitingNoteCopy(kind)).toEqual({
        prompt: 'What should the agent know?',
        submitLabel: 'Send and continue',
      })
    }
  })

  it('asks why under the choice’s own name when a permission is declined or a blocked feature deferred', () => {
    expect(waitingNoteCopy('permission', 'decline')).toBe(DECLINE_NOTE_COPY)
    expect(waitingNoteCopy('blocker', 'defer')).toBe(DEFER_NOTE_COPY)
    expect(waitingNoteCopy('blocker', 'more-info')).toEqual(waitingNoteCopy('blocker'))
    expect(waitingNoteCopy('question', 'retry')).toEqual(waitingNoteCopy('question'))
  })
})

describe('PARK_NOTE_COPY', () => {
  it('says the work is sent back to be fixed and comes back here', () => {
    expect(PARK_NOTE_COPY.submitLabel).toBe('Send back to be fixed')
    expect(PARK_NOTE_COPY.prompt).toMatch(/comes back here/)
  })
})

describe('parkNoteLimit', () => {
  it('counts from below the shared note cap', () => {
    expect(PARK_NOTE_COUNTER_FROM).toBeLessThan(PROCESS_NOTE_MAX_CHARS)
  })

  it('stays quiet while the note is well under the cap', () => {
    expect(parkNoteLimit('')).toEqual({ over: false })
    expect(parkNoteLimit('Tighten the empty state.')).toEqual({ over: false })
    expect(parkNoteLimit('x'.repeat(PARK_NOTE_COUNTER_FROM - 1))).toEqual({ over: false })
  })

  it('counts once the note nears the cap, still sendable at the cap itself', () => {
    expect(parkNoteLimit('x'.repeat(PARK_NOTE_COUNTER_FROM))).toEqual({
      counter: `${PARK_NOTE_COUNTER_FROM} / ${PROCESS_NOTE_MAX_CHARS}`,
      over: false,
    })
    expect(parkNoteLimit('x'.repeat(PROCESS_NOTE_MAX_CHARS))).toEqual({
      counter: `${PROCESS_NOTE_MAX_CHARS} / ${PROCESS_NOTE_MAX_CHARS}`,
      over: false,
    })
  })

  it('refuses a note past the cap and says why', () => {
    const limit = parkNoteLimit('x'.repeat(PROCESS_NOTE_MAX_CHARS + 1))
    expect(limit.over).toBe(true)
    expect(limit.counter).toBe(`${PROCESS_NOTE_MAX_CHARS + 1} / ${PROCESS_NOTE_MAX_CHARS}`)
    expect(limit.tooLong).toBe('Too long to send — keep it to at most 2000 characters.')
  })

  it('counts what is sent: edges trimmed, line breaks inside kept', () => {
    const padded = `  ${'z'.repeat(PROCESS_NOTE_MAX_CHARS)}\n\n  `
    expect(parkNoteLimit(padded).over).toBe(false)
    const lines = `${'a'.repeat(1000)}\n\n${'b'.repeat(1000)}`
    expect(parkNoteLimit(lines)).toMatchObject({
      counter: `${lines.length} / ${PROCESS_NOTE_MAX_CHARS}`,
      over: true,
    })
  })
})

describe('parkNoteToSend', () => {
  it('sends no note when nothing was written', () => {
    expect(parkNoteToSend('')).toBeUndefined()
    expect(parkNoteToSend('   ')).toBeUndefined()
    expect(parkNoteToSend('\n\t \n')).toBeUndefined()
  })

  it('trims the edges and keeps what is inside', () => {
    expect(parkNoteToSend('  Fix the header.  ')).toBe('Fix the header.')
    expect(parkNoteToSend('\nFirst line.\n\n  Second line.\n')).toBe(
      'First line.\n\n  Second line.',
    )
  })

  it('never cuts a note short: an over-cap note goes whole, for the composer to hold back', () => {
    const long = 'y'.repeat(PROCESS_NOTE_MAX_CHARS + 50)
    expect(parkNoteToSend(long)).toBe(long)
    expect(parkNoteToSend(`  ${long}  `)).toBe(long)
  })
})

describe('toggleRequestedProof', () => {
  it('switches a kind on, in canonical order, once', () => {
    expect(toggleRequestedProof(['live-backend'], 'unit-tests', true)).toEqual([
      'unit-tests',
      'live-backend',
    ])
    expect(toggleRequestedProof(['unit-tests'], 'unit-tests', true)).toEqual(['unit-tests'])
  })

  it('keeps a page to try when it is switched on, after the video', () => {
    expect(toggleRequestedProof(['ui-video', 'unit-tests'], TRY_IT_PROOF_KIND, true)).toEqual([
      'unit-tests',
      'ui-video',
      'try-it',
    ])
    expect(toggleRequestedProof(['try-it'], TRY_IT_PROOF_KIND, false)).toEqual([])
  })

  it('switches a kind off', () => {
    expect(toggleRequestedProof(['unit-tests', 'ui-before-after'], 'unit-tests', false)).toEqual([
      'ui-before-after',
    ])
  })
})

describe('requestProofChoices', () => {
  it('offers every kind a request can require, each pickable, when the run can produce them all', () => {
    expect(requestProofChoices()).toEqual(REQUEST_PROOF_CHOICES)
  })

  it('offers a before/after video beside the screens', () => {
    expect(requestProofChoices().find((c) => c.kind === 'ui-video')?.label).toBe(
      'Require a before/after video',
    )
  })

  it('offers a page to try at sign-off after the video', () => {
    expect(requestProofChoices().find((c) => c.kind === TRY_IT_PROOF_KIND)?.label).toBe(
      'Require a page to try at sign-off',
    )
  })

  it('holds off a kind the run cannot produce, saying why', () => {
    const choices = requestProofChoices([
      { kind: 'ui-before-after', reason: 'No runnable browser app.' },
      { kind: 'manual', reason: 'not offered here' },
    ])
    expect(choices.map((c) => [c.kind, c.unavailable])).toEqual([
      ['ui-before-after', 'No runnable browser app.'],
      ['ui-video', undefined],
      ['try-it', undefined],
      ['unit-tests', undefined],
      ['live-backend', undefined],
    ])
  })
})

describe('answerTakesFiles', () => {
  it('lets an answer in words hand over files, and no other choice', () => {
    expect(answerTakesFiles('more-info')).toBe(true)
    for (const choice of ['request-changes', 'send-to-developer', 'accept-dropped-change'] as const)
      expect(answerTakesFiles(choice)).toBe(false)
  })
})

describe('addAnswerFiles', () => {
  it('adds each picked file once, after the ones already there', () => {
    expect(addAnswerFiles(['a.txt'], ['b.txt', 'a.txt', 'c.txt'])).toEqual([
      'a.txt',
      'b.txt',
      'c.txt',
    ])
  })

  it('stops at the most files one answer hands over', () => {
    const many = Array.from({ length: 12 }, (_, i) => `f${i}`)
    expect(addAnswerFiles(['first'], many)).toHaveLength(10)
    expect(addAnswerFiles(['first'], many)[0]).toBe('first')
  })
})

describe('parkNoteCopy at a Watch it live', () => {
  it('asks what the person saw when they send it to the developer', () => {
    expect(parkNoteCopy('send-to-developer', { noteRequired: true }, true)).toBe(
      LIVE_CHECK_SEND_NOTE_COPY,
    )
  })

  it('leaves every other choice’s words as they were', () => {
    expect(parkNoteCopy('retry', undefined, true)).toBe(RETRY_NOTE_COPY)
  })
})

describe('parkAnswerOpensNote', () => {
  const brk = {
    source: 'developer' as const,
    checks: ['Unit tests'],
    files: [],
    baseRef: 'main',
    headline: 'x',
  }
  const partial = { stepId: 'verify', entryId: 'v1', shown: ['A'], notShown: ['B'] }

  it('opens the composer for a choice that takes a note, sent without one', () => {
    expect(parkAnswerOpensNote({ choice: 'send-to-developer' }, undefined)).toBe(true)
    expect(parkAnswerOpensNote({ choice: 'more-info' }, undefined)).toBe(true)
  })

  it('sends at once with a note, or for a choice that takes none', () => {
    expect(parkAnswerOpensNote({ choice: 'send-to-developer' }, 'fix it')).toBe(false)
    expect(parkAnswerOpensNote({ choice: 'continue' }, undefined)).toBe(false)
  })

  it('opens the composer for a retry whose stop takes an optional note, sent without one', () => {
    expect(parkAnswerOpensNote({ choice: 'retry', noteOptional: true }, undefined)).toBe(true)
  })

  it('sends a retry at once with a note, or when its stop takes none', () => {
    expect(parkAnswerOpensNote({ choice: 'retry', noteOptional: true }, 'Name it.')).toBe(false)
    expect(parkAnswerOpensNote({ choice: 'retry' }, undefined)).toBe(false)
  })

  it('sends a ready answer at once: its brief is written', () => {
    expect(parkAnswerOpensNote({ choice: 'more-info', preExistingBreak: brk }, undefined)).toBe(
      false,
    )
    expect(
      parkAnswerOpensNote({ choice: 'send-to-developer', preExistingBreak: brk }, undefined),
    ).toBe(false)
    expect(parkAnswerOpensNote({ choice: 'retry', partialProof: partial }, undefined)).toBe(false)
    expect(
      parkAnswerOpensNote(
        { choice: 'retry', noteOptional: true, partialProof: partial },
        undefined,
      ),
    ).toBe(false)
  })
})

describe('parkRecoveryDraft', () => {
  const recovery = { id: 'ask-developer', label: 'Ask Ana', detail: 'Post it.' }

  it('is the text a way on drafts for the gate it decides, to edit before it is sent', () => {
    expect(
      parkRecoveryDraft({
        recovery: {
          ...recovery,
          decidesGate: { gate: 'approval', action: 'send-reply', text: '@Ana bring main in?' },
        },
      }),
    ).toBe('@Ana bring main in?')
  })

  it('is nothing for a way on that drafts nothing, or no way on', () => {
    expect(
      parkRecoveryDraft({
        recovery: { ...recovery, decidesGate: { gate: 'approval', action: 'approve-and-merge' } },
      }),
    ).toBe(undefined)
    expect(parkRecoveryDraft({ recovery })).toBe(undefined)
    expect(parkRecoveryDraft({})).toBe(undefined)
  })
})

describe('parkDetailForNote', () => {
  const retry = {
    detail: 'The checks run again on the code as it is.',
    detailWithNote: 'Your note goes to “Implement”, which runs again.',
  }

  it('says what the choice does with no note while nothing is typed', () => {
    expect(parkDetailForNote(retry.detail, retry, undefined)).toBe(retry.detail)
    expect(parkDetailForNote(retry.detail, retry, '')).toBe(retry.detail)
    expect(parkDetailForNote(retry.detail, retry, '   \n ')).toBe(retry.detail)
  })

  it('says what it does with a note once one is typed', () => {
    expect(parkDetailForNote(retry.detail, retry, 'Rerun the checks')).toBe(retry.detailWithNote)
  })

  it('keeps its words for a choice a note does not change', () => {
    expect(parkDetailForNote('Run this step again.', {}, 'Try the other selector')).toBe(
      'Run this step again.',
    )
  })
})
