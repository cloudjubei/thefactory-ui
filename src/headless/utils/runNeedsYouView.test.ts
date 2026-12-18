import { describe, expect, it } from 'vitest'
import { NEEDS_YOU_PROVEN_SUMMARY } from 'thefactory-tools/constants'
import { processNeedsYouItemId } from 'thefactory-tools/utils'
import type { ProcessNeedsYouResolution } from 'thefactory-tools/types'

import {
  runOpenDecision,
  runNeedsYouDiscussDraft,
  runNeedsYouProvingCard,
  runNeedsYouTriageBrief,
  runNeedsYouView,
} from './runNeedsYouView'
import {
  NEEDS_YOU_ALL_DECIDED,
  NEEDS_YOU_COVERED_OUTCOME,
  NEEDS_YOU_FINE_OUTCOME,
  NEEDS_YOU_NOTHING,
  NEEDS_YOU_QUOTE_HEADING,
  NEEDS_YOU_TRIAGE_BRIEF,
} from './runNeedsYouViewConstants'

const VERIFY = 'Sign-off despite Verify failing — decide whether the logs are enough.'
const CACHING = 'Decide whether a transient pdfjs failure should stay cached.'
const OWN = 'lib'
const ADOPTION =
  'Wiring it into the app is not proven: `#app/11111111-2222-4333-8444-555555555555`.'

function settled(
  text: string,
  over: Partial<ProcessNeedsYouResolution> = {},
): Record<string, ProcessNeedsYouResolution> {
  const itemId = processNeedsYouItemId(text)
  return { [itemId]: { itemId, text, kind: 'resolved', at: 1, ...over } }
}

const SIGN_OFF = 'Waiting for your decision at Sign-off.'
const parkedRun = {
  status: 'parked' as const,
  park: { reason: 'gate' as const, stepId: 'sign-off', message: SIGN_OFF, parkedAt: 1 },
}

describe('runOpenDecision', () => {
  it('is the question a parked run waits on', () => {
    expect(runOpenDecision(parkedRun)).toBe(SIGN_OFF)
  })

  it('is what the manager found on the stop, when it found something', () => {
    expect(runOpenDecision(parkedRun, { line: 'Approve the video package split?' })).toBe(
      'Approve the video package split?',
    )
  })

  it('is nothing while the run is not parked', () => {
    expect(runOpenDecision({ status: 'running', park: undefined })).toBeUndefined()
    expect(runOpenDecision({ ...parkedRun, status: 'succeeded' })).toBeUndefined()
  })
})

describe('runNeedsYouView', () => {
  it('names the open decision, never nothing, when the run waits on the person', () => {
    expect(runNeedsYouView([], undefined, OWN, SIGN_OFF)).toMatchObject({
      cards: [],
      decision: SIGN_OFF,
      summary: SIGN_OFF,
      attention: true,
    })
  })

  it('names the open decision once every item is settled', () => {
    expect(runNeedsYouView([CACHING], settled(CACHING), OWN, SIGN_OFF)).toMatchObject({
      openCount: 0,
      summary: SIGN_OFF,
      attention: true,
    })
  })

  it('counts the open items first, the open decision kept beside them', () => {
    expect(runNeedsYouView([CACHING], undefined, OWN, SIGN_OFF)).toMatchObject({
      summary: '1 decision left',
      decision: SIGN_OFF,
      attention: true,
    })
  })

  it('has no decision when the run waits on nobody', () => {
    expect(runNeedsYouView([], undefined, OWN)).toMatchObject({
      decision: undefined,
      summary: NEEDS_YOU_NOTHING,
      attention: false,
    })
  })

  it('gives each item a card with its id, in the report’s order, open', () => {
    const view = runNeedsYouView([VERIFY, CACHING], undefined, OWN)
    expect(view.cards.map((c) => [c.id, c.open])).toEqual([
      [processNeedsYouItemId(VERIFY), true],
      [processNeedsYouItemId(CACHING), true],
    ])
  })

  it('never makes a card of the run’s own pending merge', () => {
    const notMerged =
      'Not merged. The work is still on the review branch and has not been merged into the feature branch or main.'
    expect(runNeedsYouView([notMerged, CACHING], undefined, OWN).cards.map((c) => c.text)).toEqual([
      CACHING,
    ])
  })

  it('never makes a card of another project’s work: that project’s story proves it', () => {
    expect(runNeedsYouView([ADOPTION, CACHING], undefined, OWN)).toMatchObject({
      openCount: 1,
      summary: '1 decision left',
    })
    expect(runNeedsYouView([ADOPTION], undefined, OWN).cards).toEqual([])
  })

  it('keeps every project’s items as cards in a run that spans its group', () => {
    expect(
      runNeedsYouView([ADOPTION, CACHING], undefined, undefined).cards.map((c) => c.text),
    ).toEqual([ADOPTION, CACHING])
  })

  it('reads a leading phrase as the card’s title and the rest as its body', () => {
    const [card] = runNeedsYouView([VERIFY], undefined, OWN).cards
    expect(card).toMatchObject({
      title: 'Sign-off despite Verify failing',
      body: 'decide whether the logs are enough.',
      text: VERIFY,
    })
  })

  it('keeps an item with no leading phrase whole as its title', () => {
    const [card] = runNeedsYouView([CACHING], undefined, OWN).cards
    expect(card).toMatchObject({ title: CACHING, body: undefined })
  })

  it('keeps an item whole when its first separator comes too late to be a title', () => {
    const long = `${'word '.repeat(20)}— and then the rest.`
    expect(runNeedsYouView([long], undefined, OWN).cards[0].body).toBeUndefined()
  })

  it('says how many decisions are left, and draws attention while any are', () => {
    const view = runNeedsYouView([VERIFY, CACHING], settled(CACHING), OWN)
    expect(view).toMatchObject({ openCount: 1, summary: '1 decision left', attention: true })
    expect(runNeedsYouView([VERIFY, CACHING], undefined, OWN).summary).toBe('2 decisions left')
  })

  it('says all is decided once every item is settled', () => {
    expect(runNeedsYouView([CACHING], settled(CACHING), OWN)).toMatchObject({
      openCount: 0,
      summary: NEEDS_YOU_ALL_DECIDED,
      attention: false,
    })
  })

  it('says nothing is left when the report left nothing', () => {
    expect(runNeedsYouView([], undefined, OWN)).toMatchObject({
      cards: [],
      summary: NEEDS_YOU_NOTHING,
      attention: false,
    })
  })

  it('notes an item marked fine as it is', () => {
    const [card] = runNeedsYouView(
      [CACHING],
      settled(CACHING, { summary: 'Fine as it is' }),
      OWN,
    ).cards
    expect(card).toMatchObject({ open: false, outcome: NEEDS_YOU_FINE_OUTCOME })
  })

  it('quotes a decision in the person’s words', () => {
    const [card] = runNeedsYouView(
      [CACHING],
      settled(CACHING, { summary: 'Keep it cached' }),
      OWN,
    ).cards
    expect(card.outcome).toBe('Decided: Keep it cached')
  })

  it('says an item was left for later', () => {
    const [card] = runNeedsYouView(
      [CACHING],
      settled(CACHING, { kind: 'deferred', summary: 'Next sprint' }),
      OWN,
    ).cards
    expect(card.outcome).toBe('Left for later: Next sprint')
  })

  it('says a feature was added to the run for it', () => {
    const [card] = runNeedsYouView(
      [CACHING],
      settled(CACHING, {
        kind: 'changed',
        change: { kind: 'feature-added', featureId: 'f2', title: 'Cap PDF size' },
      }),
      OWN,
    ).cards
    expect(card.outcome).toBe('Added “Cap PDF size” to this run — sign-off waits for it')
  })

  it('says a feature was changed and sent back for it', () => {
    const [card] = runNeedsYouView(
      [CACHING],
      settled(CACHING, {
        kind: 'changed',
        change: { kind: 'feature-changed', featureId: 'f1', title: 'Read PDFs' },
      }),
      OWN,
    ).cards
    expect(card.outcome).toBe('Changed “Read PDFs” and sent it back for a fix pass')
  })

  it('says a new story was created for it', () => {
    const [card] = runNeedsYouView(
      [CACHING],
      settled(CACHING, {
        kind: 'changed',
        change: { kind: 'story-created', storyId: 's2', title: 'Test robustness' },
      }),
      OWN,
    ).cards
    expect(card.outcome).toBe('New story “Test robustness” created')
  })
})

describe('an item covered by filed proof', () => {
  it('is settled, says it is covered by the proof in the person’s words, and carries the ids', () => {
    const [card] = runNeedsYouView(
      [CACHING],
      settled(CACHING, {
        decidedBy: 'person',
        summary: 'Passing run',
        evidenceIds: ['ev-1', 'ev-2'],
      }),
      OWN,
    ).cards
    expect(card).toMatchObject({
      open: false,
      outcome: NEEDS_YOU_COVERED_OUTCOME('Passing run'),
      evidenceIds: ['ev-1', 'ev-2'],
    })
  })

  it('covers an item the agent deferred once proof is cited', () => {
    const view = runNeedsYouView(
      [CACHING],
      settled(CACHING, { decidedBy: 'agent', evidenceIds: ['ev-1'] }),
      OWN,
    )
    expect(view).toMatchObject({ openCount: 0, summary: NEEDS_YOU_ALL_DECIDED })
    expect(view.cards[0]?.outcome).toBe(NEEDS_YOU_COVERED_OUTCOME(undefined))
  })

  it('says only that it is covered when the backend recorded its own words for it', () => {
    const [card] = runNeedsYouView(
      [CACHING],
      settled(CACHING, { summary: NEEDS_YOU_PROVEN_SUMMARY, evidenceIds: ['ev-1'] }),
      OWN,
    ).cards
    expect(card?.outcome).toBe(NEEDS_YOU_COVERED_OUTCOME(undefined))
  })

  it('carries no ids on an item settled in words alone', () => {
    const [card] = runNeedsYouView([CACHING], settled(CACHING), OWN).cards
    expect(card).not.toHaveProperty('evidenceIds')
  })
})

describe('runNeedsYouProvingCard', () => {
  const [open] = runNeedsYouView([CACHING], undefined, OWN).cards

  it('shows an open item covered at once while its proof is filed', () => {
    expect(runNeedsYouProvingCard(open!, 'Passing run')).toMatchObject({
      open: false,
      outcome: NEEDS_YOU_COVERED_OUTCOME('Passing run'),
    })
  })

  it('leaves a card alone with nothing being filed, or one already settled', () => {
    expect(runNeedsYouProvingCard(open!, undefined)).toBe(open)
    const [done] = runNeedsYouView([CACHING], settled(CACHING), OWN).cards
    expect(runNeedsYouProvingCard(done!, 'Passing run')).toBe(done)
  })
})

describe('runNeedsYouDiscussDraft', () => {
  it('quotes the item under its heading and leaves a line to write on', () => {
    expect(runNeedsYouDiscussDraft(CACHING)).toBe(
      `> **${NEEDS_YOU_QUOTE_HEADING}**\n> ${CACHING}\n\n`,
    )
  })

  it('quotes every line of a multi-line item', () => {
    expect(runNeedsYouDiscussDraft('one\ntwo')).toBe(
      `> **${NEEDS_YOU_QUOTE_HEADING}**\n> one\n> two\n\n`,
    )
  })
})

describe('runNeedsYouTriageBrief', () => {
  const RUN = '66666666-6666-4666-8666-666666666666'
  const card = (text: string, open = true) => ({ id: processNeedsYouItemId(text), text, open })

  it('asks the manager to weigh every open item and propose what to do, each item by its reference', () => {
    const brief = runNeedsYouTriageBrief(
      [card('First item.'), card('Second\nover two lines.')],
      RUN,
    )
    expect(brief.startsWith(NEEDS_YOU_TRIAGE_BRIEF.lead)).toBe(true)
    for (const line of NEEDS_YOU_TRIAGE_BRIEF.courses) expect(brief).toContain(line)
    expect(brief).toContain(NEEDS_YOU_TRIAGE_BRIEF.ask)
    expect(
      brief.endsWith(
        `1. &run/${RUN}/${processNeedsYouItemId('First item.')}\n2. &run/${RUN}/${processNeedsYouItemId('Second\nover two lines.')}`,
      ),
    ).toBe(true)
  })

  it('tells the manager to name each item by its reference too', () => {
    expect(NEEDS_YOU_TRIAGE_BRIEF.ask).toMatch(/by its reference/)
  })

  it('leaves out the items already settled', () => {
    const brief = runNeedsYouTriageBrief([card('Settled.', false), card('Open one.')], RUN)
    expect(brief).not.toContain(processNeedsYouItemId('Settled.'))
    expect(brief.endsWith(`1. &run/${RUN}/${processNeedsYouItemId('Open one.')}`)).toBe(true)
  })
})
