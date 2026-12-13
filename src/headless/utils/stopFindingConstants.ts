import type { ProcessManagerFindingKind } from 'thefactory-tools/types'

/** The words of a stop's finding card. */
export const STOP_FINDING_COPY = {
  lead: {
    act: 'Did',
    ask: 'Asks',
    'already-built': 'Already built',
  } satisfies Record<ProcessManagerFindingKind, string>,
  ready: 'Ready',
  others: 'Or',
  evidence: 'Evidence',
  showWhy: 'Why',
  hideWhy: 'Less',
} as const

/** The status tone each kind of finding shows in. */
export const STOP_FINDING_TONE: Readonly<Record<ProcessManagerFindingKind, string>> = {
  act: 'done',
  ask: 'review',
  'already-built': 'on_hold',
}
