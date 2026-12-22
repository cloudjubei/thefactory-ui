import type { ProcessManagerEvidenceKind, ProcessManagerFindingKind } from 'thefactory-tools/types'

/** Who found what a stop's card shows: the run's manager, or the plan at its gate. */
export type StopFindingSource = 'manager' | 'plan'

/**
 * One piece of evidence a finding points at, as its card names it: a chip by
 * its label that opens on what it points at — its head and a few lines.
 */
export interface StopFindingEvidenceView {
  kind: ProcessManagerEvidenceKind
  ref: string
  label: string
  head: string
  lines: string[]
}

/**
 * What was found on a stop, as every card shows it — the supervisor's ask, a
 * run's "Needs you", an ask in the chat: led by what kind it is, its line,
 * why below, the ready answer and the other answers for an ask, and the
 * evidence it points at.
 */
export interface StopFindingView {
  kind: ProcessManagerFindingKind
  source: StopFindingSource
  lead: string
  line: string
  detail?: string
  readyAnswer?: string
  /** An ask's other answers, the ready one aside. */
  options: string[]
  evidence: StopFindingEvidenceView[]
}
