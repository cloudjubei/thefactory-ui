import type { ProcessDroppedChangeWho } from 'thefactory-tools/types'

/** Who accepted a dropped change, as the person reads it. */
export const PROCESS_DROPPED_CHANGE_WHO: ProcessDroppedChangeWho = {
  person: 'You',
  agent: 'A chat agent, approved by you,',
}

/** "kept dev" / "kept the work" — the side one file of an accepted merge kept. */
export const PROCESS_DROPPED_CHANGE_KEPT = (kept: 'work' | 'base', baseRef: string): string =>
  kept === 'work' ? 'kept the work' : `kept ${baseRef}`

/** The reason of a merge a chat agent accepted dropping, on the person's approval. */
export const PROCESS_DROPPED_CHANGE_BY_AGENT = (note: string): string =>
  `${PROCESS_DROPPED_CHANGE_WHO.agent} accepted it: ${note}`

/** The base a run's record names when its work branch is gone. */
export const PROCESS_DROPPED_CHANGE_BASE_FALLBACK = 'the base'
