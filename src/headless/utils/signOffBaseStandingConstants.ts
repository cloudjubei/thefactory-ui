import type { SignOffBaseStandingFacts } from './signOffBaseStandingTypes'
import type { ProcessStatusTone } from './processView'

export const SIGN_OFF_BASE_STANDING_TONES: Record<
  SignOffBaseStandingFacts['state'],
  ProcessStatusTone
> = {
  clean: 'done',
  behind: 'review',
  conflicts: 'stuck',
  unknown: 'empty',
}

export const SIGN_OFF_BASE_STANDING_COPY = {
  bringIn: (baseRef: string) => `Bring in ${baseRef}`,
  bringingIn: (baseRef: string) => `Bringing in ${baseRef}…`,
  bringingInText: (baseRef: string) =>
    `Merging ${baseRef} in and resolving the conflicts. The same pull request is updated.`,
  theBase: 'the base',
  bringInFailed: 'The base could not be brought in.',
  files: 'Conflicting files',
} as const

export const SIGN_OFF_PUSHED_COPY = {
  bringingIn: 'Bringing them in…',
  bringInFailed: 'The pushed commits could not be brought in.',
} as const

/** Why Approve is held while the branch conflicts with its base, and when it comes back. */
export const SIGN_OFF_APPROVE_HELD = (baseRef: string) =>
  `Approve is held: it would stop on the conflict with ${baseRef}. It comes back once ${baseRef} is brought in.`
