import { PROCESS_NOTE_MAX_CHARS } from 'thefactory-tools/constants'
import type { ProcessManagerEscalationView } from 'thefactory-ui/headless'

import { RAISE_MANAGER } from './handFinishFixtures'

const BRIEF_LINE =
  'Carry on from your handover note: finish the Design integration, wire the storage interface into the editor, and add tests for each save path. '

/** A brief `length` characters long, made of whole sentences up to the last one. */
function brief(length: number): string {
  return BRIEF_LINE.repeat(Math.ceil(length / BRIEF_LINE.length))
    .slice(0, length)
    .trimEnd()
}

/** A ready answer's brief 140 characters past the shared note cap. */
export const OVER_CAP_NOTE = brief(PROCESS_NOTE_MAX_CHARS + 140)

/** A note near the cap but within it: counted, still sendable. */
export const NEAR_CAP_NOTE = brief(PROCESS_NOTE_MAX_CHARS - 80)

/** The manager's card at a turn-limit stop, its pick pre-filled with a brief past the cap. */
export const OVER_CAP_MANAGER: ProcessManagerEscalationView = {
  ...RAISE_MANAGER,
  answers: RAISE_MANAGER.answers.map((answer, at) =>
    at === 0 ? { ...answer, note: OVER_CAP_NOTE } : answer,
  ),
}
