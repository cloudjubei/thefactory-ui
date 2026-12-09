import { PROCESS_RUN_ENDED_ACTION_COPY } from 'thefactory-tools/constants'

import { PROCESS_RUN_WORDS } from './processViewConstants'

/** Heads the three choices Approve reveals. */
export const PROCESS_INTEGRATION_CHOOSER_HEAD = 'How should the approved work come in?'

/** What every choice has in common. */
export const PROCESS_INTEGRATION_CHOOSER_NOTE =
  'Test seams are left out. Next you choose who it comes in as and the words it comes in with.'

/** Heads the details of the way chosen. */
export const PROCESS_INTEGRATION_DETAILS_HEAD = {
  merge: 'Merge — who it is made as, and the merge commit’s message',
  squash: 'Merge as one commit — who it is made as, and its message',
  'pull-request': 'Open a pull request — the account, and what it says',
} as const

/** A conflict on landing: the agent that resolves it, and the work coming back to be confirmed. */
export const PROCESS_INTEGRATION_CONFLICT = {
  resolve: 'Resolve with an agent',
  resolveDetail:
    'A developer merges the base branch into the work and resolves the files, keeping both sides; the checks run, then you confirm how it is merged.',
  openPullRequest: 'Open a pull request instead',
  resolving: (baseRef: string) => `An agent is resolving the conflict with ${baseRef}`,
  resolvingDetail: (baseRef: string) =>
    `It resolves the files, ${baseRef} is merged into the work and the checks run — then the work comes back to you to confirm how it is merged.`,
  resolved: (baseRef: string) =>
    `The conflict with ${baseRef} is resolved — confirm how the work is merged`,
  resolvedDetail: (baseRef: string, checks: string | undefined) =>
    `${baseRef} was merged into the work, resolving the files below${
      checks ? `, and the checks ran on it: ${checks}` : ''
    }. Approve to merge it — the way, identity and message you chose before are kept.`,
} as const

export const PROCESS_INTEGRATION_CANCEL = 'Cancel'

export const PROCESS_INTEGRATION_RETRY = 'Try again'

/** Offered when someone else pushed to the published branch: their commits brought in first. */
export const PROCESS_INTEGRATION_BRING_IN = PROCESS_RUN_ENDED_ACTION_COPY['bring-in-pushed']

/** Why bringing in what someone else pushed did not go on. */
export const PROCESS_INTEGRATION_BRING_IN_FAILED = 'Their commits could not be brought in.'

/** Heads the choices a retry offers. */
export const PROCESS_INTEGRATION_RETRY_HEAD = 'Try again — how should the work come in?'

export const PROCESS_INTEGRATION_PR_LINK = 'Open the pull request'

export const PROCESS_INTEGRATION_COMPARE_LINK = 'Open a pull request'

export const PROCESS_INTEGRATION_NEVER_TRIED =
  'The story was approved, but its work branch was not brought in.'

/** What the sign-off's merge panel is headed with when approved work was never brought in. */
export const PROCESS_INTEGRATION_NEVER_TRIED_TITLE = PROCESS_RUN_WORDS.notMerged

/** The run's status word while its approved work is being merged, or after it was not. */
export const PROCESS_INTEGRATION_BADGE = {
  integrating: PROCESS_RUN_WORDS.merging,
  awaiting: PROCESS_RUN_WORDS.notMerged,
} as const

/**
 * Approving work in a project with no git of its own — its history is one
 * Overseer keeps privately — said without git words: there is nothing to merge
 * into and nowhere to open a pull request, only the folder the work goes into.
 */
export const PROCESS_INTEGRATION_SHADOW = {
  label: 'Approve',
  detail: 'Brings the work into the project folder.',
  busy: 'Bringing the work into the project folder…',
  done: 'Brought into the project folder',
  alreadyIn: 'Nothing to bring in — the project folder already had this work',
  failed: 'Not brought into the project folder',
  neverTried: 'The story was approved, but its work was not brought into the project folder.',
  neverTriedTitle: PROCESS_RUN_WORDS.notBroughtIn,
  integratingBadge: PROCESS_RUN_WORDS.bringingIn,
  awaitingBadge: PROCESS_RUN_WORDS.notBroughtIn,
} as const

/** An attempt to bring work in that recorded no way of doing it, said without naming one. */
export const PROCESS_INTEGRATION_WAYLESS = {
  busy: (baseRef: string) => `Bringing the work into ${baseRef}…`,
  done: (baseRef: string) => `Brought into ${baseRef}`,
  failed: (baseRef: string) => `Not brought into ${baseRef}`,
} as const
