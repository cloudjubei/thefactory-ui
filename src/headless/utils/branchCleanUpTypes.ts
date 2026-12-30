import type { BranchCleanUp, BranchCleanUpInput, BranchCleanUpResult } from 'thefactory-tools/types'

/** Where a project's clean-up stands on the screen. */
export interface BranchCleanUpState {
  /** The project's setting is on. */
  active: boolean
  /** The person is waiting for the list, so its reading is shown. */
  waiting: boolean
  list?: BranchCleanUp
  /** Why a clean-up confirmed before is paused, kept while it is read again. */
  paused?: string
  /** Why the list could not be read. */
  readError?: string
  /** Why confirming or turning off failed. */
  error?: string
  /** The person confirmed: how many branches they chose, and what happened once that is known. */
  confirmed?: { asked: number; result?: BranchCleanUpResult }
}

/** One branch of the card, with where it is or why it stays. */
export interface BranchCleanUpRow {
  branch: string
  detail: string
}

/** The "First clean-up" card, before it is confirmed. */
export interface BranchCleanUpListView {
  kind: 'list'
  /** Said instead of the branches: they are being looked for, or there are none. */
  note?: string
  /** Why the branches could not be read, or why the last press failed. */
  problem?: string
  remove: BranchCleanUpRow[]
  keep: BranchCleanUpRow[]
  /** The confirming button with exactly the branches drawn; absent while there is no list to confirm. */
  confirm?: { label: string; branches: BranchCleanUpInput['branches'] }
  canRetry: boolean
}

/** What the card says once confirmed. */
export interface BranchCleanUpDoneView {
  kind: 'done'
  text: string
  /** Branches that were chosen but stayed. */
  kept: BranchCleanUpRow[]
}

/** Why a clean-up confirmed before is not running. */
export interface BranchCleanUpPausedView {
  kind: 'paused'
  problem: string
  retrying: boolean
}

export type BranchCleanUpView =
  | BranchCleanUpListView
  | BranchCleanUpDoneView
  | BranchCleanUpPausedView

/** The card with what its buttons do. */
export interface BranchCleanUpCardProps {
  view: BranchCleanUpView
  /** The setting is being saved, so turning it off waits. */
  saving: boolean
  /** Confirm the branches the card drew. */
  onConfirm: (drawn: BranchCleanUpInput['branches']) => void
  onTurnOff: () => void
  onRetry: () => void
  /** Start with the branches that stay shown. */
  initialKeptOpen?: boolean
}
