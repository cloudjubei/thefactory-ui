import type { NoteSummary } from './projectNotesTypes'

/** A note as a listing gives it: with the active decisions that replace it, if any. */
export type ListedNote = NoteSummary & { supersededBy?: string[] }

/** One thing a decision replaces: a note of the same owner, or a file path. */
export type DecisionReplaced<N extends ListedNote = ListedNote> =
  | { kind: 'note'; note: N }
  | { kind: 'file'; path: string }

/** A row of the notes list: a note in force, and for a decision what it replaces. */
export type NoteListRow<N extends ListedNote = ListedNote> = {
  note: N
  replaces: DecisionReplaced<N>[]
}

/** What a decision's Replaces field reads as: the ids and paths, or why it cannot be read. */
export type ReplacesRead = { supersedes: string[] } | { error: string }

/** Whose notes a decision's replaced note tokens point into. */
export type ReplacesOwner = { kind: 'project' } | { kind: 'group'; groupId: string }

/** A `proposeDecisionNote` call as its card shows it. */
export type DecisionNoteProposal = {
  label: string
  value: string
  description?: string
  supersedes: string[]
  groupId?: string
}
