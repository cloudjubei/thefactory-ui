import { useEffect, useState, type ReactNode } from 'react'
import type { ProcessRun } from 'thefactory-tools/types'
import { processStopRef, StopDrafts, useStopDraft } from 'thefactory-ui/headless'

import { MANAGER_PICK_RUN } from './managerPickFixtures'
import { REVIEW_GAP_FOLLOW_UPS_RUN } from './reviewGapFixtures'

/** What was typed at the stop before. */
export const STOP_CHANGED_WORDS =
  'Good enough for now: the export opens in the sheet, and the dates can wait.'

/** The stop the run came to while the note was open. */
export const STOP_CHANGED_RUN: ProcessRun = REVIEW_GAP_FOLLOW_UPS_RUN

/** Each state the scene shows, by its id. */
export const STOP_CHANGED_STATES = [
  {
    id: 'words-kept',
    title: 'A note was open',
    description:
      'The run came to another stop under an open note: the note closed, nothing was sent, and its words stay above the new answers until they are put away.',
  },
  {
    id: 'next-note',
    title: 'The next note starts with them',
    description:
      'Add a note on the new stop: the field starts with the words that were not sent, and they go only with the answer pressed now.',
  },
  {
    id: 'nothing-sent',
    title: 'A question was open',
    description:
      'A question before stopping the run was open, with no words: the card says that nothing was sent.',
  },
  {
    id: 'another-feature',
    title: 'It was another feature’s stop',
    description:
      'The words were written at the stop of one feature and the next one’s shows now: the notice names the feature they were for, and no note here starts with them.',
  },
  {
    id: 'too-late',
    title: 'The answer came too late',
    description:
      'A note was sent for a stop the run had just left: the host refuses it and says why, the page shows the stop the run is at now, and the words stay in view for the next note.',
  },
] as const

/** The feature the words were written for in the state that shows another's stop. */
export const STOP_CHANGED_FEATURE = 'Export the menu as a sheet'

export type StopChangedState = (typeof STOP_CHANGED_STATES)[number]['id']

export const stopChangedState = (id: string | null): StopChangedState =>
  STOP_CHANGED_STATES.find((one) => one.id === id)?.id ?? 'words-kept'

function Open({ words }: { words: string }) {
  useStopDraft({ open: true, words })
  return null
}

/** Has words open at an earlier stop, then comes to the one its cards show. */
export function StopMoved({
  words,
  feature,
  children,
}: {
  words: string
  /** The feature the words were written for, when the stop shown is another's. */
  feature?: string | undefined
  children: ReactNode
}) {
  const [moved, setMoved] = useState(false)
  useEffect(() => setMoved(true), [])
  const stop = processStopRef(moved ? STOP_CHANGED_RUN : MANAGER_PICK_RUN)?.key
  return (
    <StopDrafts
      stop={stop}
      place={{ id: moved ? 'shown' : (feature ?? 'shown'), label: moved ? undefined : feature }}
    >
      {moved ? null : <Open words={words} />}
      {children}
    </StopDrafts>
  )
}
