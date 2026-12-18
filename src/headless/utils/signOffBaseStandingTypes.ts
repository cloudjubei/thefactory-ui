import type { GetProcessGroupSignOffResponse } from '../api/generated/types.gen'
import type { ProcessStatusTone } from './processView'

type SignOffRepoFacts = GetProcessGroupSignOffResponse['repos'][number]

/** Where a branch under review stands against its base, as the host read it. */
export type SignOffBaseStanding = NonNullable<SignOffRepoFacts['baseStanding']>

/** What the host says a sign-off shows of a {@link SignOffBaseStanding}. */
export type SignOffBaseStandingFacts = NonNullable<SignOffRepoFacts['baseStandingView']>

/** What a repo knows of its base at a sign-off. */
export interface SignOffBaseStandingSource {
  baseStanding?: SignOffBaseStanding
  baseStandingView?: SignOffBaseStandingFacts
}

/** A repo's standing at a sign-off with the base its repo names. */
export interface SignOffRepoBaseStanding {
  source: SignOffBaseStandingSource
  repoBaseRef: string | undefined
}

/** Bringing the base in on the branch under review, so its pull request merges cleanly. */
export interface SignOffBringInBase {
  label: string
  detail: string
  /** Asked and on its way: the button shows it working. */
  busy: boolean
}

/** Commits pushed to a repo's open pull request since publish, as a sign-off row shows them. */
export interface SignOffPushedRow {
  /** How many, in a line. */
  text: string
  /** Merge them into the work, check it again and update the pull request. */
  bringIn: SignOffBringInBase
}

/** Where a repo's branch stands against its base, as a sign-off row shows it. */
export interface SignOffBaseStandingRow {
  state: SignOffBaseStandingFacts['state']
  badge: { label: string; tone: ProcessStatusTone }
  /** What it means, in a sentence. */
  text: string
  /** With conflicts: the files they are in. */
  files: string[]
  /** Said beside Approve: approving would stop on the base. */
  approveWarning?: string
  /** Offered while it conflicts, or on its way once asked. */
  bringIn?: SignOffBringInBase
  /** What was pushed to its pull request since publish, with bringing it in. */
  pushed?: SignOffPushedRow
  /** The base its proof ran on. */
  proof?: SignOffProofBaseRow
}

/** The base a repo's proof ran on, as a sign-off row shows it. */
export interface SignOffProofBaseRow {
  /** "Proven on <sha>". */
  text: string
  /** Set once the base moved on since: the proof is older than it. */
  stale?: string
}
