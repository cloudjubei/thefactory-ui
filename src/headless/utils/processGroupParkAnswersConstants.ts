import type { ProcessGroupResumeChoice } from 'thefactory-tools/types'

import type { GroupStopNoteReach } from './processGroupParkAnswersTypes'

/** Whom the group run hands the note of each answer to; every other answer's is only kept with the decision. */
export const GROUP_STOP_NOTE_REACH: Partial<Record<ProcessGroupResumeChoice, GroupStopNoteReach>> =
  {
    'retry-leg': 'leg',
    'retry-rebuild': 'needing-legs',
    'skip-rebuild': 'needing-legs',
    'retry-package-publish': 'needing-legs',
    'skip-package-publish': 'needing-legs',
  }

/** The caption over a note's field, by who reads it. */
export const GROUP_STOP_NOTE_CAPTIONS: Record<GroupStopNoteReach, string> = {
  leg: 'What should the agent know?',
  'needing-legs': 'What should the legs that need it know?',
  record: 'A note to keep with this decision',
}
