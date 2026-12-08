import type { GitLogCommit, GitUnifiedBranch } from '../api/generated/types.gen'

/** A branch a ref field offers: its name is the ref it fills. */
export type ProcessLaunchRefBranch = {
  kind: 'branch'
  key: string
  value: string
  name: string
  /** Said beside it: the branch checked out, or one only the remote has. */
  tag?: string
}

/** A recent commit a ref field offers: its full sha is the ref it fills. */
export type ProcessLaunchRefCommit = {
  kind: 'commit'
  key: string
  value: string
  sha: string
  subject: string
  /** How long ago it was written, in a few words. */
  when: string
}

/** One row a ref field offers. */
export type ProcessLaunchRefChoice = ProcessLaunchRefBranch | ProcessLaunchRefCommit

/** What a repo's git answers, as a ref field reads it. */
export type ProcessLaunchRefSource = {
  branches: readonly GitUnifiedBranch[]
  commits: readonly GitLogCommit[]
}

/** A ref field's rows to draw: each heading first, then its rows, as one list to move through. */
export type ProcessLaunchRefRow =
  | { kind: 'heading'; key: string; text: string }
  | { kind: 'choice'; key: string; choice: ProcessLaunchRefChoice; at: number }
