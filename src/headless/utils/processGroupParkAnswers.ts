import type { ProcessGroupParkChoice } from 'thefactory-tools/types'

import { GROUP_STOP_NOTE_CAPTIONS, GROUP_STOP_NOTE_REACH } from './processGroupParkAnswersConstants'
import { PROCESS_GROUP_STOP_CONFIRM_COPY } from './processGroupViewConstants'
import type { ParkAnswersView, ParkAnswerView } from './processParkAnswersTypes'

function answerView(offer: ProcessGroupParkChoice): ParkAnswerView<ProcessGroupParkChoice> {
  return {
    key: offer.choice,
    choice: offer.choice,
    label: offer.label,
    does: offer.detail,
    pick: false,
    offer,
  }
}

/**
 * The answers to a group run's own stop, laid out as a run's are: each a
 * button with a note a press away beside it, whose field says who reads that
 * note, and stopping the group run a quiet link that asks first. Pure.
 */
export function processGroupParkAnswersView(
  choices: readonly ProcessGroupParkChoice[],
): ParkAnswersView<ProcessGroupParkChoice> {
  const { body, confirm } = PROCESS_GROUP_STOP_CONFIRM_COPY
  return {
    answers: choices
      .filter((offer) => offer.choice !== 'abandon')
      .map((offer) => ({
        ...answerView(offer),
        optionalNote: GROUP_STOP_NOTE_CAPTIONS[GROUP_STOP_NOTE_REACH[offer.choice] ?? 'record'],
        ...(offer.primary ? { leads: true as const } : {}),
      })),
    minor: choices
      .filter((offer) => offer.choice === 'abandon')
      .map((offer) => ({ ...answerView(offer), confirm: { text: body, label: confirm } })),
    fromManager: false,
  }
}
