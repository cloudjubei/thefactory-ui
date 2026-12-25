import type { ProcessParkAction, ProcessStepKind } from 'thefactory-tools/types'

import type { ParkNoteReach } from './processAnswerNoteTypes'

/** What the composer of an added note asks, by where the host takes the note. */
export const ANSWER_NOTE_COPY: Readonly<Record<ParkNoteReach, string>> = {
  agent: 'What should the agent know?',
  record: 'A note to keep with this decision',
}

/** The choices that open a form of their own, or a field in place, rather than go at once. */
export const ANSWER_FORM_CHOICES: ReadonlySet<ProcessParkAction> = new Set([
  'change-proof',
  'split-follow-up',
  'recover',
])

/** The answers that send the work to an agent, which is told their note. */
export const ANSWER_NOTE_TO_AGENT: ReadonlySet<ProcessParkAction> = new Set([
  'send-to-developer',
  'resolve-base-conflict',
])

/** The steps an agent works: only these are told what a new try's note says. */
export const ANSWER_AGENT_STEP_KINDS: ReadonlySet<ProcessStepKind> = new Set([
  'agent',
  'judge',
  'report',
])
