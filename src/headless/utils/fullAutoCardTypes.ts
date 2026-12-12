import type { ProcessFullAutoTrigger, WorkScope } from 'thefactory-tools/types'

/** One trigger's check as a full-auto card shows it: its short tag, its name, and whether it fired. */
export interface FullAutoCheckView {
  trigger: ProcessFullAutoTrigger
  /** T1 to T6. */
  tag: string
  label: string
  fired: boolean
  /** The rule that decided, by its key; `clean` when none fired. */
  rule: string
  evidence: string[]
  /** The rule needed a judgement, not a deterministic read. */
  judged: boolean
}

/** Whether a full-auto answer can be undone now, was undone, or is not one to undo. */
export type FullAutoUndoState = 'available' | 'undone' | 'none'

/** One thing full auto did on a stop, as its card shows it: an answer it gave, or a stop it handed over naming the trigger. */
export interface FullAutoCardView {
  id: string
  at: number
  kind: 'answered' | 'escalated'
  /** The stop's kind in a word or two: Plan gate, Sign-off, Permission… */
  stop: string
  /** What it chose, past tense with how the work came in, or the trigger that fired. */
  headline: string
  why: string
  /** What it read: paths, names, fields, amounts. */
  evidence: string[]
  /** All six checks, T1 first. */
  checks: FullAutoCheckView[]
  /** The trigger that handed it over, by its label. */
  fired?: string
  /** What it filed before answering, one line each. */
  filed: string[]
  undo: FullAutoUndoState
  undoneAt?: number
  /** Once undone: what the undo reached — the stop back, or what already ran and stays. */
  undoneDetail?: string
  runId?: string
  rootRunId?: string
  scope?: WorkScope
}
