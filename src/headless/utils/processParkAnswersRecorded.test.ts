import { PROCESS_TURN_LIMIT_RAISE_LABEL } from 'thefactory-tools/constants'
import type { ProcessManagerAnswer, ProcessParkChoice } from 'thefactory-tools/types'
import { describe, expect, it } from 'vitest'

import { parkAnswerRetryPickStart, processParkAnswersView } from './processParkAnswers'
import recorded from './processParkAnswersRecorded.json'
import type { ParkAnswerView } from './processParkAnswersTypes'

/**
 * Every card a run's manager answered, as recorded up to 12-24, by its shape alone. `cards` is how
 * many had it. A choice is `choice`, or `choice^turns` for the raise of a spent turn limit. An
 * answer is `choice:label:note[:turns]`: its label is the stop's `own`, `-` for none, or `wordsN`
 * (`raiseN` when they raise the limit); its note is `noteN`, or `-`. No recorded words are kept.
 */
type RecordedCard = (typeof recorded)[number]

const limitOf = (maxTurns: number) => ({ limitTurns: true, maxTurns })

const choicesOf = ({ choices }: RecordedCard): ProcessParkChoice[] =>
  choices.split(' ').map((written) => {
    const [choice, raise] = written.split('^') as [ProcessParkChoice['choice'], string?]
    return {
      choice,
      label: raise === undefined ? `the stop’s ${choice}` : PROCESS_TURN_LIMIT_RAISE_LABEL,
      detail: `what ${choice} does`,
      ...(raise === undefined
        ? {}
        : { turnLimit: { current: limitOf(50), suggested: limitOf(Number(raise) || 100) } }),
    }
  })

const answersOf = (card: RecordedCard): ProcessManagerAnswer[] =>
  card.answers.split(' ').map((written) => {
    const [choice, label, note, turns] = written.split(':') as [
      ProcessManagerAnswer['choice'],
      string,
      string,
      string?,
    ]
    const own = choicesOf(card).find((offer) => offer.choice === choice)?.label
    const words = label.startsWith('raise') ? `Raise the limit ${label}` : label
    return {
      choice,
      ...(label === '-' ? {} : { label: label === 'own' ? own : words }),
      ...(note === '-' ? {} : { note }),
      ...(turns ? { turnLimit: limitOf(Number(turns)) } : {}),
    }
  })

const cardOf = (card: RecordedCard) => {
  const view = processParkAnswersView(choicesOf(card), { answers: answersOf(card) })
  return [...view.answers, ...view.minor]
}

/** What an answer sends as it stands: a raise goes at the limit it starts from. */
const sends = (answer: ParkAnswerView) =>
  JSON.stringify([
    answer.choice,
    answer.offer.recovery?.id,
    answer.note,
    parkAnswerRetryPickStart(answer.offer, answer).turnLimit,
  ])

/** What an answer's row reads as before it is opened. */
const reads = ({ label, stopLabel, withoutNote }: ParkAnswerView) =>
  JSON.stringify([label, stopLabel, withoutNote])

const cardsWhere = (holds: (answers: ParkAnswerView[]) => boolean) =>
  recorded.reduce((sum, card) => sum + (holds(cardOf(card)) ? card.cards : 0), 0)

describe('processParkAnswersView on every recorded manager-answered card', () => {
  it('reads them all', () => {
    expect(cardsWhere((answers) => answers.length > 0)).toBe(738)
  })

  it('lists no two answers that send the same thing', () => {
    expect(cardsWhere((answers) => new Set(answers.map(sends)).size < answers.length)).toBe(0)
  })

  it('shows no reworded answer without what the stop calls it', () => {
    expect(
      cardsWhere((answers) =>
        answers.some((a) => a.label !== a.offer.label && a.stopLabel !== a.offer.label),
      ),
    ).toBe(0)
  })

  it('names no two answers of a card the same, but two raises the manager wrote, each with its why', () => {
    const alike = (answers: ParkAnswerView[]) =>
      answers.filter((a) => answers.some((b) => b !== a && reads(a) === reads(b)))
    expect(
      cardsWhere((answers) => alike(answers).some((a) => a.choice !== 'retry' || !a.note)),
    ).toBe(0)
    expect(cardsWhere((answers) => alike(answers).length > 0)).toBe(28)
  })

  it('leaves no choice the stop offers out', () => {
    for (const card of recorded) {
      const listed = new Set(cardOf(card).map((answer) => answer.choice))
      expect(choicesOf(card).filter((offer) => !listed.has(offer.choice))).toEqual([])
    }
  })
})
