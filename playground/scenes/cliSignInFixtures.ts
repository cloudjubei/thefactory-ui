import type { SignInSessionState } from 'thefactory-tools/types'
import type {
  ListCliImageVersionsResponse,
  StartCliAuthLoginData,
} from '../../src/headless/api/generated/types.gen'
import { fakeCliSignIn } from '../../src/fakeBackend/fixtures/account'
import { SIGN_IN_SESSIONS_EVENT } from '../../src/headless/utils/signInSessionConstants'
import type { FixtureRoutes } from './onFixtures'

/** How a state's sign-in goes once pressed. */
export type CliSignInEnding = 'open' | 'finished' | 'failed' | 'timed-out' | 'refused'

/** What the backend said when a sign-in failed, as the CLI's own login reports it. */
export const CLI_SIGN_IN_FAILED_REASON = 'The login exited before it saved a credential.'

const STORED = [
  { id: 'claude-work', cli: 'claude-code', name: 'Claude Code (work)' },
  {
    id: 'codex-home',
    cli: 'codex',
    name: 'Codex (home)',
    authStatus: { authenticated: false, checkedAt: '2026-11-27T09:00:00.000Z' },
  },
].map((login) => ({
  ...login,
  fileNames: [],
  createdAt: '2026-11-20T09:00:00.000Z',
  updatedAt: '2026-11-20T09:00:00.000Z',
}))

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
): FixtureRoutes {
  const imageList = images ?? CLI_SIGN_IN_CLAUDE_BUILT
  return {
    '/api/v1/cli-auth-caches': () => STORED,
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
        ...(ending === 'failed' ? { error: CLI_SIGN_IN_FAILED_REASON } : {}),
      },
    },
  }
}
