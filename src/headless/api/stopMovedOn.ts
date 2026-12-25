import type { ProcessRun } from 'thefactory-tools/types'

import { errorBodyField, errorStatus } from './errorMessage'
import type { ResumeProcessRunErrors } from './generated'

const MOVED_ON: ResumeProcessRunErrors[409]['code'] = 'stop-moved-on'

/**
 * Whether an answer was refused as the stop it names is no longer there, with
 * the run as it is now where the host answers one — none for a group. Any other
 * refusal, a 409 for another reason among them, is not this.
 */
export function stopMovedOn(err: unknown): { run?: ProcessRun } | undefined {
  if (errorStatus(err) !== 409 || errorBodyField(err, 'code') !== MOVED_ON) return undefined
  const run = errorBodyField(err, 'run') as ProcessRun | undefined
  return run ? { run } : {}
}
