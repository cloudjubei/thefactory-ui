import type { ProcessDroppedChangeGroup } from './processDroppedChangeTypes'
import type { SignoffAttentionInput } from './signoffPageTypes'

/** A section of the sign-off as Details names it: its chip's words, and where its Verify stands. */
export type SignoffDetailsSection = Pick<SignoffAttentionInput, 'mode' | 'standing'> & {
  /** "#168.1", or "Fix · pass 1" for a section with no reference. */
  name: string
}

/** What the sign-off's Details are built from. */
export type SignoffDetailsInput = {
  /** The changed files a code review was told lie outside the features' scope. */
  outsideScope: readonly string[]
  sections: readonly SignoffDetailsSection[]
  /** Each merge accepted dropping changes. */
  dropped: readonly Pick<ProcessDroppedChangeGroup, 'mergeSha' | 'files'>[]
  /** Whether a file or proof can be added. */
  filesAndProof: boolean
  /** What approving posts to tickets, when the sign-off says it. */
  ticket: string | undefined
}

/** Which row of Details: what each holds is drawn by the card. */
export type SignoffDetailsRowKey = 'scope' | 'accepted' | 'files' | 'ticket'

/** One folded row of Details: its title and what it says while folded. */
export type SignoffDetailsRow = {
  key: SignoffDetailsRowKey
  title: string
  summary: string
}

/** The sign-off card's one folded Details section, last in the card. */
export type SignoffDetailsView = {
  title: string
  /** What Details says while folded: each row in a word or two. */
  summary: string
  rows: SignoffDetailsRow[]
}
