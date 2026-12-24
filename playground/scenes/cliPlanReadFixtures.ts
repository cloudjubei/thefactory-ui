import type {
  CliAuthStatus,
  CliPlanUsageReadData,
  RedactedCliAuthCacheEntry,
} from '../../src/headless/api/generated'
import { CLI_PLAN_USAGE_READ_EVENT } from '../../src/headless/utils/cliLoginCheckConstants'
import type { FixtureRoutes } from './onFixtures'
import { PERSISTED_PLAN_NOW, planSettingsRoutes } from './planWindowSettingsFixtures'

/** Where Check now stands in a state: the plan read still running, or how it settled unread. */
export type CliPlanReadSceneState = 'reading' | 'failed' | 'not-reported'

/** The states, in the order the showcase lists them. */
export const CLI_PLAN_READ_STATES: readonly CliPlanReadSceneState[] = [
  'reading',
  'failed',
  'not-reported',
]

/** The day the settings are read against, `YYYY-MM-DD`: the plan windows' fixed clock's. */
export const CLI_PLAN_READ_TODAY = new Date(PERSISTED_PLAN_NOW).toISOString().slice(0, 10)

/** One message the backend sends the page's socket. */
export type CliPlanReadTold = { event: string; data: unknown }

type PressedLogin = { credentialId: string; cli: string }

const CLAUDE: PressedLogin = { credentialId: 'claude-code', cli: 'claude-code' }
const CODEX: PressedLogin = { credentialId: 'codex', cli: 'codex' }

/**
 * The login each state presses Check now on, and the logins its settings list. The pressed one
 * comes first, as the settings sort by CLI, so a phone shows its line without scrolling.
 */
const PRESSED: Record<CliPlanReadSceneState, { login: PressedLogin; listed: readonly string[] }> = {
  reading: { login: CLAUDE, listed: ['claude-code', 'cursor-agent'] },
  failed: { login: CLAUDE, listed: ['claude-code', 'cursor-agent'] },
  'not-reported': { login: CODEX, listed: ['codex', 'cursor-agent'] },
}

/** How each state's plan read settles; `undefined` while it is still running. */
const SETTLED: Record<
  CliPlanReadSceneState,
  Pick<CliPlanUsageReadData, 'outcome' | 'detail'> | undefined
> = {
  reading: undefined,
  failed: { outcome: 'failed', detail: 'The CLI did not start in time.' },
  'not-reported': {
    outcome: 'not-reported',
    detail: 'Codex reports plan usage only on chat turns.',
  },
}

const SIGNED_IN: CliAuthStatus = {
  authenticated: true,
  checkedAt: new Date(PERSISTED_PLAN_NOW).toISOString(),
  source: 'probe',
}

/**
 * The CLI settings with Check now pressed on one login, answered as the backend answers it: the
 * sign-in check finds the login signed in, the plan read is taken at once, and, in a state whose
 * read settles, the read's word is told as soon as it is asked for, as a CLI that reports no plan
 * usage does.
 */
export class CliPlanReadFixture {
  readonly pressed: string
  /** The CLI of the login pressed. */
  readonly pressedCli: string
  readonly routes: FixtureRoutes
  private readonly _hearers = new Set<(told: CliPlanReadTold) => void>()
  private readonly _signedIn = new Set<string>()

  constructor(state: CliPlanReadSceneState) {
    const { login, listed: shown } = PRESSED[state]
    const settled = SETTLED[state]
    const base = planSettingsRoutes()
    const listed = base['/api/v1/cli-auth-caches']!
    this.pressed = login.credentialId
    this.pressedCli = login.cli
    this.routes = {
      ...base,
      '/api/v1/cli-auth-caches': (params, query) =>
        (listed(params, query) as RedactedCliAuthCacheEntry[])
          .filter((entry) => shown.includes(entry.id))
          .map((entry) =>
            this._signedIn.has(entry.id) ? { ...entry, authStatus: SIGNED_IN } : entry,
          ),
      'POST /api/v1/cli-runs/probe/auth': (_params, _query, body) => {
        this._signedIn.add((body as { credentialId: string }).credentialId)
        return SIGNED_IN
      },
      'POST /api/v1/cli-runs/probe/plan-usage': () => {
        if (settled) {
          const data: CliPlanUsageReadData = { ...login, ...settled }
          this._tell({ event: CLI_PLAN_USAGE_READ_EVENT, data })
        }
        return { ...login, joined: false }
      },
    }
  }

  /** Hears each message the backend sends; returns how to stop hearing. */
  hear(hearer: (told: CliPlanReadTold) => void): () => void {
    this._hearers.add(hearer)
    return () => {
      this._hearers.delete(hearer)
    }
  }

  private _tell(told: CliPlanReadTold): void {
    for (const hearer of this._hearers) hearer(told)
  }
}
