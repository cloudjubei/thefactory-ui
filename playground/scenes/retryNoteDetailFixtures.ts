import type { ProcessParkChoice } from 'thefactory-tools/types'

/** "Try again" after a developer that changed nothing on the commit the checks failed at. */
export const RETRY_AFTER_UNCHANGED: Pick<ProcessParkChoice, 'detail' | 'detailWithNote'> = {
  detail:
    'Nothing changed since “Checks” failed, so “Checks” runs again on the code as it is. Add a note to send it to “Implement” instead.',
  detailWithNote: 'Your note goes to “Implement”, which runs again.',
}

/** A note asking for the checks again — words that go to the developer, not the checks. */
export const RETRY_NOTE_DRAFT =
  'Rerun Checks after confirming this branch has the dev repair that regenerates the backend client.'
