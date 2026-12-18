import type { ProcessParkChoice } from 'thefactory-tools/types'
import { processParkChoices } from 'thefactory-tools/utils'

/** "Try again" as a verify step that could not check offers it — read from the shared park choices. */
export const RETRY_OPTIONAL_NOTE_OFFER: ProcessParkChoice = processParkChoices(
  'step-unchecked',
).find((c) => c.choice === 'retry')!

/** A note telling the verifier what to do about the reason its approval did not count. */
export const RETRY_OPTIONAL_NOTE_DRAFT =
  'Name the recording in your approval, under the same subject as its before.'
