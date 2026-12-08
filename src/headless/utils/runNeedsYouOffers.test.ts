import { describe, expect, it } from 'vitest'
import type { ReachabilityOffer } from 'thefactory-tools/types'

import {
  runNeedsYouChoosingCard,
  runNeedsYouItemOffers,
  runNeedsYouOffersView,
  settleNeedsYouOfferChoice,
  startNeedsYouOfferChoice,
} from './runNeedsYouOffers'
import type { NeedsYouCard } from './runNeedsYouViewTypes'

const offer = (label: string, title: string): ReachabilityOffer => ({
  label,
  feature: { title, description: `Show it in the ${label}.`, acceptance: 'It shows.' },
})

const HEADER = offer('Run header', 'Plan chip in the run header')
const MENU = offer('Run menu', 'Plan item in the run menu')
const SIGNOFF = offer('Sign-off', 'Plan link at sign-off')

const CARD: NeedsYouCard = {
  id: 'ny-1',
  text: 'Where does GET /runs/:id/plan go?',
  title: 'Where does GET /runs/:id/plan go?',
  body: undefined,
  open: true,
  outcome: undefined,
  resolve: { label: 'Fine as it is', kind: 'resolved' },
}

describe('runNeedsYouItemOffers', () => {
  it('gives the read item’s offers by its id', () => {
    const state = {
      status: 'ready' as const,
      items: [
        { id: 'ny-0', text: 'Other.' },
        { id: 'ny-1', text: CARD.text, offers: [HEADER, MENU] },
      ],
    }
    expect(runNeedsYouItemOffers(state, 'ny-1')).toEqual([HEADER, MENU])
    expect(runNeedsYouItemOffers(state, 'ny-0')).toBeUndefined()
  })

  it('gives none for an empty list, while loading, or after a failed read', () => {
    const empty = { status: 'ready' as const, items: [{ id: 'ny-1', text: 'x', offers: [] }] }
    expect(runNeedsYouItemOffers(empty, 'ny-1')).toBeUndefined()
    expect(runNeedsYouItemOffers({ status: 'loading' }, 'ny-1')).toBeUndefined()
    expect(runNeedsYouItemOffers({ status: 'failed', message: 'No.' }, 'ny-1')).toBeUndefined()
  })
})

describe('runNeedsYouOffersView', () => {
  it('puts the recommended first in front, the others after it in their order', () => {
    const view = runNeedsYouOffersView([HEADER, MENU, SIGNOFF], 0, undefined)
    expect(view?.lead).toEqual({
      index: 0,
      label: 'Run header',
      title: 'Plan chip in the run header',
      adds: 'Adds “Plan chip in the run header” to this run',
      description: 'Show it in the Run header.',
      recommended: true,
    })
    expect(view?.others.map((o) => [o.index, o.recommended])).toEqual([
      [1, false],
      [2, false],
    ])
    expect(view?.error).toBeUndefined()
  })

  it('puts a selected other in front, the recommended back among the others', () => {
    const view = runNeedsYouOffersView([HEADER, MENU, SIGNOFF], 2, undefined)
    expect(view?.lead.label).toBe('Sign-off')
    expect(view?.lead.recommended).toBe(false)
    expect(view?.others.map((o) => o.label)).toEqual(['Run header', 'Run menu'])
  })

  it('falls back to the recommended when the selection is not an offer', () => {
    expect(runNeedsYouOffersView([HEADER, MENU], 5, undefined)?.lead.index).toBe(0)
  })

  it('says why the last choice was refused, and nothing while one is on its way', () => {
    const refused = { status: 'failed' as const, message: 'The run has ended.' }
    expect(runNeedsYouOffersView([HEADER], 0, refused)?.error).toBe('The run has ended.')
    const adding = { status: 'adding' as const, title: HEADER.feature.title }
    expect(runNeedsYouOffersView([HEADER], 0, adding)?.error).toBeUndefined()
  })

  it('is nothing when the item offers no placements', () => {
    expect(runNeedsYouOffersView(undefined, 0, undefined)).toBeUndefined()
    expect(runNeedsYouOffersView([], 0, undefined)).toBeUndefined()
  })
})

describe('runNeedsYouChoosingCard', () => {
  it('shows an open card settled, saying what is added, while its choice is on its way', () => {
    const card = runNeedsYouChoosingCard(CARD, { status: 'adding', title: 'Plan chip' })
    expect(card).toEqual({ ...CARD, open: false, outcome: 'Adding “Plan chip”…' })
  })

  it('leaves the card as it is with no choice, a refused one, or once the run settled it', () => {
    expect(runNeedsYouChoosingCard(CARD, undefined)).toBe(CARD)
    expect(runNeedsYouChoosingCard(CARD, { status: 'failed', message: 'No.' })).toBe(CARD)
    const settled = { ...CARD, open: false, outcome: 'Added “Plan chip” to this run' }
    expect(runNeedsYouChoosingCard(settled, { status: 'adding', title: 'Plan chip' })).toBe(settled)
  })
})

describe('offer choices', () => {
  it('records a choice on its way, replacing a refused one', () => {
    const refused = { 'ny-1': { status: 'failed' as const, message: 'No.' } }
    expect(startNeedsYouOfferChoice(refused, 'ny-1', 'Plan chip')).toEqual({
      'ny-1': { status: 'adding', title: 'Plan chip' },
    })
  })

  it('drops a choice once done and keeps the others', () => {
    const choices = {
      'ny-1': { status: 'adding' as const, title: 'Plan chip' },
      'ny-2': { status: 'adding' as const, title: 'Menu item' },
    }
    expect(settleNeedsYouOfferChoice(choices, 'ny-1', undefined)).toEqual({
      'ny-2': { status: 'adding', title: 'Menu item' },
    })
  })

  it('keeps a refused choice with why', () => {
    const choices = { 'ny-1': { status: 'adding' as const, title: 'Plan chip' } }
    expect(settleNeedsYouOfferChoice(choices, 'ny-1', 'The run has ended.')).toEqual({
      'ny-1': { status: 'failed', message: 'The run has ended.' },
    })
  })
})
