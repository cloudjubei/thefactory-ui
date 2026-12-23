import type {
  ProcessManagerAskOnceState,
  ProcessManagerLimitKey,
  ProcessManagerLimits,
} from 'thefactory-tools/types'

/** Whose manager limits a page raises: a run's, or a group run's own. */
export type ProcessManagerLimitsTarget =
  | { kind: 'run'; runId: string }
  | { kind: 'group-run'; groupRunId: string }

/** A run's manager limits raised on its page: shown at once, put back with why when refused. */
export type ProcessManagerLimitsState = {
  /** The limits raised here, shown over the run's own until the run catches up. */
  raised: Partial<ProcessManagerLimits>
  applying: boolean
  /** Why the last raise was refused. */
  error: string | null
}

/** Raise limits on a run page: what the form calls, and how its last raise went. */
export type ProcessManagerRaise = {
  /** Raise `limits` — only the changed ones — for this run, and for new runs too when `alsoForNewRuns`. Resolves `false` when refused or nothing changed. */
  apply: (limits: Partial<ProcessManagerLimits>, alsoForNewRuns: boolean) => Promise<boolean>
  applying: boolean
  error: string | null
  /** The tick box's words: "Also for new runs in <project or group>"; no tick box without it. */
  alsoFor?: string
}

/** What a Manager chip is handed of Raise limits: the form while it is offered, and the last refusal's reason either way. */
export type ProcessManagerRaiseOffer = {
  raise?: ProcessManagerRaise
  error?: string
}

/** One stepper of the Raise limits form: the new value in its unit, and what it was and what was used. */
export type ProcessManagerRaiseRow = {
  key: ProcessManagerLimitKey
  label: string
  value: string
  hint: string
  /** Whether it can step down: never below the limit now, or what was used of it. */
  canLower: boolean
}

/** Asking a run's manager once from its stop: under way from the click, put back with why when refused. */
export type ProcessManagerAskOnceLocal = {
  asking: boolean
  /** Why the last ask was refused. */
  error: string | null
}

/** Asking the manager once on a stop's manager line: where it stands as shown, the link, and why the last ask failed. */
export type ProcessManagerAskOnceLine = {
  state: ProcessManagerAskOnceState | undefined
  /** Ask it once; absent outside an app talking to a backend. */
  ask?: () => void
  error: string | null
}
