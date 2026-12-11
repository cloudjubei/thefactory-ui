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

/** Bringing the base in on the branch under review, so its pull request merges cleanly. */
export interface SignOffBringInBase {
  label: string
  detail: string
  /** Asked and on its way: the button shows it working. */
  busy: boolean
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
}
