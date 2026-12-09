import { describe, expect, it, vi } from 'vitest'
import type { ChatAppNote } from 'thefactory-tools/types'
import { getChatContextKey, processRunChatContext } from 'thefactory-tools/utils'
import {
  type ComposerReviewRun,
  answerDecisionCardWithNote,
  composerAnswerHandBack,
  composerAnswerNote,
  composerClearsOnSend,
  composerMessageRoute,
  composerRunIdOfChat,
  reviewDecisionNoteMetadata,
  reviewGateNoteAnswer,
} from './composerAnswer'
import { COMPOSER_ANSWER_TEXT } from './composerAnswerConstants'

const decision = { id: 'g1', toolName: 'askColleagueReviewDecision', args: { reply: 'Hi' } }
const cliDecision = { id: 'g2', toolName: 'mcp__overseer__askColleagueReviewDecision' }
const other = { id: 'g3', toolName: 'writeFile' }

const gateRun = (over: Record<string, unknown> = {}): ComposerReviewRun =>
  ({
    id: 'run-1',
    ticketReview: { groupId: 'g', ticketKey: 'ZNR-756', round: 2 },
    park: { reason: 'gate' as const, stepId: 'approval' },
    plan: { steps: [{ id: 'approval', kind: 'gate' as const, gateKind: 'actions' as const }] },
    ...over,
  }) as unknown as ComposerReviewRun

describe('composerMessageRoute', () => {
  it('sends the message as ever when nothing waits on the person', () => {
    expect(composerMessageRoute([other])).toEqual({ kind: 'send' })
    expect(composerMessageRoute(undefined)).toEqual({ kind: 'send' })
  })

  it('answers the waiting decision card with the message, under its bare name or a CLI’s', () => {
    expect(composerMessageRoute([other, decision])).toEqual({
      kind: 'decision-note',
      grant: decision,
    })
    expect(composerMessageRoute([cliDecision])).toEqual({
      kind: 'decision-note',
      grant: cliDecision,
    })
  })

  it('answers a review run’s approval with the message when no card waits in the chat', () => {
    expect(composerMessageRoute([other], gateRun())).toEqual({
      kind: 'run-gate-note',
      runId: 'run-1',
    })
    expect(composerMessageRoute([decision], gateRun())).toEqual({
      kind: 'decision-note',
      grant: decision,
    })
  })

  it('sends as ever while the run is not at its approval, or is no review', () => {
    expect(composerMessageRoute([], gateRun({ park: undefined }))).toEqual({ kind: 'send' })
    expect(
      composerMessageRoute([], gateRun({ park: { reason: 'step-waiting', stepId: 'approval' } })),
    ).toEqual({ kind: 'send' })
    expect(composerMessageRoute([], gateRun({ ticketReview: undefined }))).toEqual({ kind: 'send' })
  })
})

describe('composerRunIdOfChat', () => {
  it('is the run whose own chat the person types in', () => {
    const own = getChatContextKey(
      processRunChatContext({ id: 'run-1', scope: { kind: 'project', projectId: 'osc-be' } }),
    )
    expect(composerRunIdOfChat(own)).toBe('run-1')
  })

  it('is no run in a ticket’s review chat, which no review run works in, or any other chat', () => {
    const review = getChatContextKey({
      type: 'GROUP_TOPIC',
      groupId: 'g',
      topicId: 'review-ZNR-756',
    })
    const topic = getChatContextKey({
      type: 'PROJECT_TOPIC',
      projectId: 'osc-be',
      topicId: 'notes',
    })
    expect(composerRunIdOfChat(review)).toBeUndefined()
    expect(composerRunIdOfChat(topic)).toBeUndefined()
    expect(composerRunIdOfChat(undefined)).toBeUndefined()
  })
})

describe('composerAnswerNote', () => {
  it('is the message, its files named after it', () => {
    expect(composerAnswerNote('  resolved manually  ', [])).toBe('resolved manually')
    expect(composerAnswerNote('see this', ['chat-files/a.png', 'chat-files/b.log'])).toBe(
      'see this\n\nFiles: chat-files/a.png, chat-files/b.log',
    )
    expect(composerAnswerNote('', ['chat-files/a.png'])).toBe('Files: chat-files/a.png')
  })

  it('carries the composer’s app notes, numbered as the person saw them, their pictures among the files', () => {
    const pick: ChatAppNote = {
      id: 'n1',
      projectId: 'p',
      comment: '  make it\n green ',
      kind: 'pick',
      targets: [
        {
          kind: 'element',
          selector: '#up',
          outerHtml: '<button id="up">Upgrade</button>',
          rect: { x: 0, y: 0, width: 1, height: 1 },
        },
        { kind: 'area', rect: { x: 0, y: 0, width: 1, height: 1 } },
      ],
      source: { kind: 'app', title: 'Billing' },
      screenshotFile: 'chat-files/shot-1.png',
    } as ChatAppNote
    const mark: ChatAppNote = {
      id: 'n2',
      projectId: 'p',
      comment: '',
      kind: 'mark',
      targets: [{ kind: 'area', rect: { x: 0, y: 0, width: 1, height: 1 } }],
      source: { kind: 'app', title: 'Billing' },
      screenshotFile: 'chat-files/a.png',
    } as ChatAppNote
    expect(composerAnswerNote('see these', ['chat-files/a.png'], [pick, mark])).toBe(
      'see these\n\nNotes on the page:\n1. Pick “Upgrade” button + 1 more: make it green\n2. Mark Area on Billing\n\nFiles: chat-files/a.png, chat-files/shot-1.png',
    )
    expect(composerAnswerNote('', [], [mark])).toBe(
      'Notes on the page:\n1. Mark Area on Billing\n\nFiles: chat-files/a.png',
    )
    expect(composerAnswerNote('ok', [], [])).toBe('ok')
  })
  it('names the recordings’ clips and bundles among the files', () => {
    expect(
      composerAnswerNote(
        'look',
        ['a.png'],
        [],
        [
          {
            clip: 'c/clip.webm',
            bundle: 'c/clip.webm.recording',
            streams: ['video'],
            ticked: ['video'],
          },
          { clip: null, bundle: 'c/r.recording', streams: ['console'], ticked: [] },
        ],
      ),
    ).toBe('look\n\nFiles: a.png, c/clip.webm, c/clip.webm.recording, c/r.recording')
  })
})

describe('reviewDecisionNoteMetadata', () => {
  it('answers the card with the note as its choice', () => {
    expect(reviewDecisionNoteMetadata('I’ve resolved this one manually')).toEqual({
      args: { choice: 'note', note: 'I’ve resolved this one manually' },
    })
  })
})

describe('reviewGateNoteAnswer', () => {
  it('sends the round back with the note, as Keep reviewing does', () => {
    expect(reviewGateNoteAnswer('please also mention X')).toEqual({
      choice: 'request-changes',
      note: 'please also mention X',
    })
  })
})

describe('COMPOSER_ANSWER_TEXT', () => {
  it('names what the card folds to once answered from the composer', () => {
    expect(COMPOSER_ANSWER_TEXT.noteSent.text).toBe('Your message went to the card')
    expect(COMPOSER_ANSWER_TEXT.noteSent.tone).toBe('done')
  })
})

describe('answerDecisionCardWithNote', () => {
  it('approves the card’s call once with the note as its answer', async () => {
    const decide = vi.fn(async () => undefined)
    expect(await answerDecisionCardWithNote({ decide }, 'resolved manually')).toBe(true)
    expect(decide).toHaveBeenCalledWith('once', {
      args: { choice: 'note', note: 'resolved manually' },
    })
  })

  it('answers false when the card would not take it, so the message is handed back', async () => {
    const decide = vi.fn(async () => {
      throw new Error('gone')
    })
    expect(await answerDecisionCardWithNote({ decide }, 'x')).toBe(false)
  })
})

describe('composerClearsOnSend', () => {
  it('clears the composer once a waiting card or run approval takes the message, whatever the host chose', () => {
    expect(composerClearsOnSend({ kind: 'decision-note', grant: decision }, false)).toBe(true)
    expect(composerClearsOnSend({ kind: 'run-gate-note', runId: 'run-1' }, false)).toBe(true)
    expect(composerClearsOnSend({ kind: 'decision-note', grant: decision }, undefined)).toBe(true)
  })

  it('leaves an ordinary send to the host, clearing by default', () => {
    expect(composerClearsOnSend({ kind: 'send' }, false)).toBe(false)
    expect(composerClearsOnSend({ kind: 'send' }, true)).toBe(true)
    expect(composerClearsOnSend({ kind: 'send' }, undefined)).toBe(true)
  })
})

describe('composerAnswerHandBack', () => {
  const sent = { text: 'Ship it', attachments: ['.factory/attachments/plan.pdf'] }

  it('puts back the text and files of a refused message the composer emptied', () => {
    expect(composerAnswerHandBack(sent, { text: '', attachments: [] })).toEqual({
      text: 'Ship it',
      attachments: ['.factory/attachments/plan.pdf'],
    })
  })

  it('puts them ahead of what the person typed or attached since, once each', () => {
    const back = composerAnswerHandBack(sent, {
      text: 'Wait',
      attachments: ['.factory/attachments/new.png', '.factory/attachments/plan.pdf'],
    })
    expect(back?.text.startsWith('Ship it')).toBe(true)
    expect(back?.text.endsWith('Wait')).toBe(true)
    expect(back?.attachments).toEqual([
      '.factory/attachments/plan.pdf',
      '.factory/attachments/new.png',
    ])
  })

  it('keeps what was typed since when the message had no text', () => {
    expect(
      composerAnswerHandBack(
        { text: '', attachments: ['a.png'] },
        { text: 'Wait', attachments: [] },
      ),
    ).toEqual({ text: 'Wait', attachments: ['a.png'] })
  })

  it('hands back the refused message’s recordings ahead of any kept since, each once', () => {
    const rec = (name: string) => ({
      clip: null,
      bundle: `.factory/attachments/c/${name}.recording`,
      streams: ['console' as const],
      ticked: [],
    })
    expect(
      composerAnswerHandBack(
        { ...sent, recordings: [rec('a')] },
        { text: '', attachments: [], recordings: [rec('b'), rec('a')] },
      ),
    ).toEqual({
      text: 'Ship it',
      attachments: ['.factory/attachments/plan.pdf'],
      recordings: [rec('a'), rec('b')],
    })
    expect(
      composerAnswerHandBack(
        { ...sent, recordings: [] },
        { text: '', attachments: [], recordings: [rec('b')] },
      ),
    ).toEqual({
      text: 'Ship it',
      attachments: ['.factory/attachments/plan.pdf'],
      recordings: [rec('b')],
    })
  })

  it('hands nothing back for a message with app notes, which the composer still holds', () => {
    expect(
      composerAnswerHandBack(
        { ...sent, appNotes: [{ id: 'n' }] },
        { text: 'Ship it', attachments: [] },
      ),
    ).toBeNull()
    expect(
      composerAnswerHandBack({ ...sent, appNotes: [] }, { text: '', attachments: [] }),
    ).toEqual({
      text: 'Ship it',
      attachments: ['.factory/attachments/plan.pdf'],
    })
  })
})
