import type { CliPlan } from 'thefactory-tools/types'

import type { RedactedCliAuthCacheEntry } from '../api/generated'
import type { CliImageBuild } from './cliImageViewTypes'
import type { CliPlanField, CliPlanFieldContext, CliPlanView } from './cliPlanTypes'
import type { CliSignInSnapshot } from './cliSignInTypes'

/** What a collapsed CLI agent card says about its image, beside the version. */
export type CliAgentCardNotice =
  /** A build runs: its version and running time. */
  | { kind: 'building'; update: CliImageBuild }
  /** The last build failed or could not be started; `hint` is why. */
  | { kind: 'failed'; label: string; hint: string }
  /** A build seen running in this view finished. */
  | { kind: 'updated'; label: string }

/** What {@link CliAgentCardNotice} is read from, beside the image row. */
export interface CliAgentCardNoticeContext {
  /** Why the last press on the build button was refused. */
  startError?: string
  /** Ids of the builds this view saw running. */
  watched: ReadonlySet<string>
}

/** The parts of a stored CLI login its collapsed line reads. */
export type CliLoginLineLogin = Pick<RedactedCliAuthCacheEntry, 'id' | 'name' | 'authStatus'>

/** What a login's collapsed line is read against. */
export interface CliLoginLineContext {
  /** How many logins its CLI has. */
  loginCount: number
  /** The default login across every CLI. */
  activeCredentialId?: string | null
  /** The view's sign-in, whichever login it is for. */
  reauth: CliSignInSnapshot
  /** The login Re-authenticate was last pressed on. */
  reauthPressed: string | null
}

/** One stored login as a collapsed CLI agent card shows it. */
export interface CliLoginLineView {
  name: string
  /** It is the default, and its CLI has another login to tell it from. */
  isDefault: boolean
  /** Absent for a login never checked. */
  signIn?: 'authenticated' | 'needs-reauth'
  /** Why the login needs signing in again. */
  signInHint?: string
  /** Re-authenticate is offered on the line. */
  canReauthenticate: boolean
  /** Its sign-in was pressed and is on its way to the backend. */
  starting: boolean
  /** Its sign-in is open. */
  signingIn: boolean
  /** Why its last sign-in pressed here did not start or finish. */
  error?: string
}

/** A plan panel's typed fields, saved when the panel goes. */
export interface CliPlanKeptOnLeave {
  /** The plan as saved; nothing is typed without one. */
  plan: CliPlan | undefined
  /** What the fields showed before anything was typed. */
  view: CliPlanView
  /** What each field shows now. */
  texts: Record<CliPlanField | 'included', string>
  context: CliPlanFieldContext
  save: (plan: CliPlan) => void
}
