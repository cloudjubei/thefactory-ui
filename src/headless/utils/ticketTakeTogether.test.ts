import { describe, expect, it } from 'vitest'

import {
  referenceSuggestions,
  takeTogetherPlan,
  takeTogetherView,
  ticketKeysOfText,
  withPickedTicket,
  withReferencePicked,
} from './ticketTakeTogether'
import { TAKE_TOGETHER_TEXT } from './ticketTakeTogetherConstants'

describe('ticketKeysOfText', () => {
  it('reads every key typed, split by commas or spaces, each once, as keys are written', () => {
    expect(ticketKeysOfText(' 4624, eng-7  ENG-7;4625 ')).toEqual(['4624', 'ENG-7', '4625'])
  })

  it('reads none from nothing typed', () => {
    expect(ticketKeysOfText('')).toEqual([])
    expect(ticketKeysOfText(' , ')).toEqual([])
  })
})

describe('withPickedTicket', () => {
  it('picks a ticket at the end, and unpicks one picked', () => {
    expect(withPickedTicket(['A-1'], 'A-2')).toEqual(['A-1', 'A-2'])
    expect(withPickedTicket(['A-1', 'A-2'], 'A-1')).toEqual(['A-2'])
  })
})

describe('takeTogetherPlan', () => {
  it('names the first picked in the path and the rest as taken with it', () => {
    expect(takeTogetherPlan(['4638', '4639', '4640'], '')).toEqual({
      ticketKey: '4638',
      body: { alsoTicketKeys: ['4639', '4640'] },
    })
  })

  it('sends the reference tickets typed, leaving out any that is taken', () => {
    expect(takeTogetherPlan(['4638', '4639'], '4624, 4639')).toEqual({
      ticketKey: '4638',
      body: { alsoTicketKeys: ['4639'], contextTicketKeys: ['4624'] },
    })
  })

  it('is nothing with fewer than two picked', () => {
    expect(takeTogetherPlan([], '4624')).toBeUndefined()
    expect(takeTogetherPlan(['4638'], '4624')).toBeUndefined()
  })
})

describe('referenceSuggestions', () => {
  const tickets = [
    { key: '4624', summary: 'V1 : Actions Widget spec' },
    { key: '4638', summary: 'V1 : Actions Widget Android' },
    { key: '4639', summary: 'V1 : Actions Widget iOS' },
    { key: 'ENG-7', summary: 'Fix rounding' },
  ]

  it('offers the tickets read whose key or words match what is being typed, leaving out the taken and the typed', () => {
    expect(referenceSuggestions(tickets, '46', ['4638'])).toEqual(['4624', '4639'])
    expect(referenceSuggestions(tickets, '4639, widget', ['4638'])).toEqual(['4624'])
    expect(referenceSuggestions(tickets, 'eng', [])).toEqual(['ENG-7'])
  })

  it('offers nothing before a word is typed, and at most five', () => {
    expect(referenceSuggestions(tickets, '', [])).toEqual([])
    expect(referenceSuggestions(tickets, '4624, ', [])).toEqual([])
    const many = Array.from({ length: 8 }, (_, i) => ({ key: `A-${i}`, summary: 'a' }))
    expect(referenceSuggestions(many, 'a', [])).toHaveLength(5)
  })

  it('offers each ticket once, however many lists hold it', () => {
    expect(referenceSuggestions([...tickets, tickets[3]!], 'eng', [])).toEqual(['ENG-7'])
  })
})

describe('withReferencePicked', () => {
  it('puts the picked key in place of the word being typed, ready for the next', () => {
    expect(withReferencePicked('46', '4624')).toBe('4624, ')
    expect(withReferencePicked('4625, wid', '4624')).toBe('4625, 4624, ')
    expect(withReferencePicked('', '4624')).toBe('4624, ')
  })
})

describe('takeTogetherView', () => {
  const tickets = [
    { key: '4624', summary: 'Spec' },
    { key: '4638', summary: 'Android' },
  ]
  const view = (over: Partial<Parameters<typeof takeTogetherView>[0]> = {}) =>
    takeTogetherView({ picked: [], references: '', starting: undefined, tickets, ...over })

  it('is nothing while no ticket is picked', () => {
    expect(view()).toBeUndefined()
  })

  it('asks for one more while one is picked', () => {
    expect(view({ picked: ['4638'] })).toMatchObject({
      keys: ['4638'],
      line: TAKE_TOGETHER_TEXT.picked(1),
      hint: TAKE_TOGETHER_TEXT.pickOneMore,
      canTake: false,
      taking: false,
      button: TAKE_TOGETHER_TEXT.take,
    })
  })

  it('offers Take together with two or more, the reference tickets read from what is typed', () => {
    const shown = view({ picked: ['4638', '4639'], references: '46' })
    expect(shown).toMatchObject({
      keys: ['4638', '4639'],
      line: TAKE_TOGETHER_TEXT.picked(2),
      canTake: true,
      references: {
        text: '46',
        keys: ['46'],
        suggestions: ['4624'],
        label: TAKE_TOGETHER_TEXT.references,
        placeholder: TAKE_TOGETHER_TEXT.referencesHint,
        note: TAKE_TOGETHER_TEXT.referencesNote,
      },
    })
    expect(shown).not.toHaveProperty('hint')
  })

  it('shows the take on its way at once, and holds a second press', () => {
    expect(
      view({
        picked: ['4638', '4639'],
        starting: { key: '4638', action: 'plan', alsoKeys: ['4639'] },
      }),
    ).toMatchObject({ canTake: false, taking: true, button: TAKE_TOGETHER_TEXT.taking })
  })

  it('holds Take together while another chat is opening', () => {
    expect(
      view({ picked: ['4638', '4639'], starting: { key: 'A-1', action: 'discuss' } }),
    ).toMatchObject({ canTake: false, taking: false })
  })

  it('never says land in its words', () => {
    const { picked, pick, unpick, ...lines } = TAKE_TOGETHER_TEXT
    for (const line of [...Object.values(lines), picked(2), pick('4638'), unpick('4638')]) {
      expect(line).not.toMatch(/\bland/i)
    }
  })
})
