import type { SignInSessionState } from 'thefactory-tools/types'
import type {
  CliTool,
  ListCliImageVersionsResponse,
  RedactedCliAuthCacheEntry,
  StartCliAuthLoginData,
} from '../../src/headless/api/generated/types.gen'
import { fakeCliSignIn } from '../../src/fakeBackend/fixtures/account'
import type { CredentialCapture } from '../../src/headless/utils/credentialCaptureTypes'
import { SIGN_IN_SESSIONS_EVENT } from '../../src/headless/utils/signInSessionConstants'
import type { FixtureRoutes } from './onFixtures'

/** How a state's sign-in goes once pressed. */
export type CliSignInEnding = 'open' | 'finished' | 'failed' | 'timed-out' | 'refused'

/** What the backend said when a sign-in failed, as the CLI's own login reports it. */
export const CLI_SIGN_IN_FAILED_REASON = 'The login exited before it saved a credential.'

/** A failed sign-in whose reason names a page to visit, shaped as Google's account check reads for Antigravity. */
export const CLI_SIGN_IN_FAILED_PAGE_REASON =
  'Antigravity sign-in stopped: Account verification is required for your personal Antigravity plan. Verify your account to continue. (https://accounts.google.com/v3/signin/continue?flowName=GlifWebSignIn)'

/** What each CLI's login says when its sign-in fails: Antigravity's names the page Google verifies the account on. */
const FAILED_REASONS: Partial<Record<CliTool, string>> = {
  antigravity: CLI_SIGN_IN_FAILED_PAGE_REASON,
}

const STORED_FILES = {
  fileNames: [],
  createdAt: '2026-11-20T09:00:00.000Z',
  updatedAt: '2026-11-20T09:00:00.000Z',
}

const STORED: RedactedCliAuthCacheEntry[] = [
  { id: 'claude-work', cli: 'claude-code', name: 'Claude Code (work)', ...STORED_FILES },
  {
    id: 'codex-home',
    cli: 'codex',
    name: 'Codex (home)',
    authStatus: {
      authenticated: false,
      checkedAt: '2026-11-27T09:00:00.000Z',
      source: 'run-failure',
    },
    ...STORED_FILES,
  },
]

/** One stored Antigravity login and nothing else, so its Re-authenticate is the one a state presses. */
export const CLI_SIGN_IN_STORED_ANTIGRAVITY: RedactedCliAuthCacheEntry[] = [
  {
    id: 'antigravity-personal',
    cli: 'antigravity',
    name: 'Antigravity (personal)',
    ...STORED_FILES,
  },
]

/** The agent's sign-in card: a chat run needs Codex signed in again. */
export const CLI_SIGN_IN_CARD: CredentialCapture = {
  id: 'cap-cli',
  purpose: 'Run the review with your Codex login',
  provider: 'cli-login',
  preset: 'codex',
  replacesId: 'codex-home',
  status: 'requested',
  requestedAt: '2026-11-27T09:00:00.000Z',
}

/** The agent's sign-in card for the stored Antigravity login, whose failed sign-in names a page. */
export const CLI_SIGN_IN_CARD_ANTIGRAVITY: CredentialCapture = {
  ...CLI_SIGN_IN_CARD,
  purpose: 'Run the review with your Antigravity login',
  preset: 'antigravity',
  replacesId: 'antigravity-personal',
}

const CHECKED = new Date().toISOString()
const STARTED = new Date(Date.now() - 4000).toISOString()

/** Every CLI the add form offers has a built image, so picking one offers sign-in. */
export const CLI_SIGN_IN_CLAUDE_BUILT: ListCliImageVersionsResponse = {
  docker: 'ok',
  images: [
    {
      cli: 'claude-code',
      image: 'fake/claude-code',
      installed: '1.0.0',
      latest: '1.0.0',
      latestCheckedAt: CHECKED,
      state: 'up-to-date',
    },
    {
      cli: 'cursor-agent',
      image: 'fake/cursor-agent',
      installed: '1.0.0',
      latest: '1.0.0',
      latestCheckedAt: CHECKED,
      state: 'up-to-date',
    },
    {
      cli: 'codex',
      image: 'fake/codex',
      installed: '1.0.0',
      latest: '1.0.0',
      latestCheckedAt: CHECKED,
      state: 'up-to-date',
    },
    {
      cli: 'antigravity',
      image: 'fake/antigravity',
      installed: '1.0.0',
      latest: '1.0.0',
      latestCheckedAt: CHECKED,
      state: 'up-to-date',
    },
  ],
}

/** Antigravity's image is present, so the add form offers sign-in. */
export const CLI_SIGN_IN_ANTIGRAVITY_BUILT: ListCliImageVersionsResponse = {
  docker: 'ok',
  images: [
    {
      cli: 'antigravity',
      image: 'fake/antigravity',
      installed: '1.0.0',
      latest: '1.0.0',
      latestCheckedAt: CHECKED,
      state: 'up-to-date',
    },
  ],
}

/** Antigravity's image is not built, so the add form asks to install it. */
export const CLI_SIGN_IN_ANTIGRAVITY_MISSING: ListCliImageVersionsResponse = {
  docker: 'ok',
  images: [
    {
      cli: 'antigravity',
      image: 'fake/antigravity',
      latest: '1.0.0',
      latestCheckedAt: CHECKED,
      state: 'not-built',
    },
  ],
}

/** Antigravity's image is building, so the add form shows the install progress. */
export const CLI_SIGN_IN_ANTIGRAVITY_INSTALLING: ListCliImageVersionsResponse = {
  docker: 'ok',
  images: [
    {
      cli: 'antigravity',
      image: 'fake/antigravity',
      latest: '1.0.0',
      latestCheckedAt: CHECKED,
      state: 'updating',
      update: {
        updateId: 'install-antigravity',
        cli: 'antigravity',
        targetVersion: '1.0.0',
        status: 'building',
        startedAt: STARTED,
        logTail: '',
      },
    },
  ],
}

/** The CLI settings' reads and the sign-in route, answered with made-up logins. */
export function cliSignInRoutes(
  ending: CliSignInEnding,
  images?: ListCliImageVersionsResponse,
  stored: readonly RedactedCliAuthCacheEntry[] = STORED,
): FixtureRoutes {
  const imageList = images ?? CLI_SIGN_IN_CLAUDE_BUILT
  return {
    '/api/v1/cli-auth-caches': () => stored,
    '/api/v1/cli-configs/active': () => ({
      enabled: { 'claude-code': true, codex: true, antigravity: true },
    }),
    '/api/v1/cli-runs/subscription-windows': () => [],
    '/api/v1/cli-runs/probe/models': () => ({ models: [], efforts: [] }),
    '/api/v1/cli-runs/probe/capability': () => [],
    '/api/v1/cli-images': () => imageList,
    'POST /api/v1/cli-images/check': () => imageList,
    'POST /api/v1/cli-images/update': () => ({ updateId: 'install-antigravity' }),
    '/api/v1/sign-in-sessions': () => ({ sessions: [] }),
    'DELETE /api/v1/sign-in-sessions/{sessionId}': () => ({ closed: true }),
    'POST /api/v1/sign-in-sessions/{sessionId}/answer': () => ({ accepted: true }),
    'POST /api/v1/cli-auth/login': (_params, _query, body) => {
      if (ending === 'refused') throw new Error('refused')
      return { session: fakeCliSignIn(body as StartCliAuthLoginData['body']) }
    },
  }
}

/** The socket message the backend sends once a pressed sign-in ends as the state says, if it does. */
export function cliSignInEndedMessage(
  ending: CliSignInEnding,
  request: StartCliAuthLoginData['body'],
): { event: string; data: { session: SignInSessionState } } | undefined {
  if (ending === 'open' || ending === 'refused') return undefined
  return {
    event: SIGN_IN_SESSIONS_EVENT,
    data: {
      session: {
        ...fakeCliSignIn(request),
        status: ending,
        ...(ending === 'failed'
          ? { error: FAILED_REASONS[request.cli] ?? CLI_SIGN_IN_FAILED_REASON }
          : {}),
      },
    },
  }
}
