import type {
  CliAgentSubscriptionStatus,
  CliAuthStatus,
  CliPlanUsageReadData,
  CliTool,
  ListCliImageVersionsResponse,
  RunCliCapabilityCheckResponse,
  StartCliAuthLoginData,
} from '../../src/headless/api/generated/types.gen'
import { CLI_PLAN_USAGE_READ_EVENT } from '../../src/headless/utils/cliLoginCheckConstants'
import { expandSteps } from './cliAgentCardSteps'
import { CliImageUpdateSocket } from './cliImageUpdateFixtures'
import { cliPlanRoutes, type CliPlanSignIn } from './cliPlanFixtures'
import { cliSignInRoutes, type CliSignInEnding } from './cliSignInFixtures'
import { FixtureRefusal, type FixtureRoutes, type SceneStep } from './onFixtures'

/** Epoch ms every state is read at: plan windows and a running build's time. */
export const CLI_AGENT_CARDS_NOW = Date.UTC(2026, 11, 23, 18, 40)

/** The day every state is read at, `YYYY-MM-DD`. */
export const CLI_AGENT_CARDS_TODAY = '2026-12-23'

const HOUR_S = 3600
const NOW_S = CLI_AGENT_CARDS_NOW / 1000
const STAMP = new Date(CLI_AGENT_CARDS_NOW).toISOString()
const M = 1_000_000
const CLAUDE = 'Claude Code'
const CURSOR = 'Cursor Agent'
const INSTALLED = '2.1.357'
const LATEST = '2.1.358'
const UPDATE = `Update to ${LATEST}`

type ImageRow = ListCliImageVersionsResponse['images'][number]
type ImageUpdate = NonNullable<ImageRow['update']>

/** How a login's sign-in stands; left out, it was never checked. */
type SignedIn = 'yes' | 'no'

type Login = CliPlanSignIn & { signedIn?: SignedIn; windows?: CliAgentSubscriptionStatus }

const week = (
  usedPercent: number | undefined,
  hoursToReset: number,
  status: string,
): CliAgentSubscriptionStatus => ({
  windows: [
    {
      windowMinutes: 7 * 24 * 60,
      resetsAt: NOW_S + hoursToReset * HOUR_S,
      status,
      ...(usedPercent !== undefined ? { usedPercent } : {}),
    },
  ],
})

const WEEK_OK = week(undefined, 72, 'allowed')
const WEEK_NEAR = week(94, 72, 'allowed_warning')
const WEEK_REACHED = week(100, 2, 'rejected')
const WEEK_RESET = week(94, -6 * 24, 'allowed_warning')

const CLAUDE_LOGIN: Login = {
  id: 'claude',
  cli: 'claude-code',
  cliName: CLAUDE,
  name: 'claude',
  plan: {
    presetId: 'ultra',
    billing: 'subscription',
    feeMonthlyUSD: 200,
    paidBy: 'me',
    since: '2026-11-27',
    renewDay: 27,
  },
  since: '2026-11-27',
  usedThisMonthMicroUSD: 409 * M,
  signedIn: 'yes',
  windows: WEEK_OK,
}

const CLAUDE_WORK_LOGIN: Login = {
  id: 'claude-work',
  cli: 'claude-code',
  cliName: CLAUDE,
  name: 'claude-work',
  plan: {
    presetId: 'max',
    billing: 'subscription',
    feeMonthlyUSD: 100,
    paidBy: 'me',
    since: '2026-12-03',
    renewDay: 3,
  },
  since: '2026-12-03',
  usedThisMonthMicroUSD: 57 * M,
  signedIn: 'no',
  windows: WEEK_REACHED,
}

const ANTIGRAVITY_LOGIN: Login = {
  id: 'antigravity',
  cli: 'antigravity',
  cliName: 'Antigravity',
  name: 'antigravity',
}

const CURSOR_LOGIN: Login = {
  id: 'cursor',
  cli: 'cursor-agent',
  cliName: CURSOR,
  name: 'cursor',
  plan: {
    presetId: 'pro',
    billing: 'subscription',
    feeMonthlyUSD: 20,
    paidBy: 'me',
    since: '2026-12-02',
    renewDay: 2,
  },
  since: '2026-12-02',
  usedThisMonthMicroUSD: 38 * M,
  signedIn: 'yes',
  windows: { windowsNotReported: true },
}

const CODEX_LOGIN: Login = {
  id: 'codex',
  cli: 'codex',
  cliName: 'Codex',
  name: 'codex',
  plan: { presetId: 'free', billing: 'subscription', feeMonthlyUSD: 0, paidBy: 'me' },
  signedIn: 'yes',
  windows: {
    windows: [
      { usedPercent: 62, windowMinutes: 5 * 60, resetsAt: NOW_S + 2 * HOUR_S },
      { usedPercent: 18, windowMinutes: 7 * 24 * 60, resetsAt: NOW_S + 96 * HOUR_S },
    ],
  },
}

const CLAUDE_CURRENT: ImageRow = {
  cli: 'claude-code',
  image: 'cli-claude-code',
  installed: INSTALLED,
  latest: INSTALLED,
  latestCheckedAt: STAMP,
  state: 'up-to-date',
}

const CLAUDE_BEHIND: ImageRow = { ...CLAUDE_CURRENT, latest: LATEST, state: 'update-available' }

const BUILD: ImageUpdate = {
  updateId: 'build-claude',
  cli: 'claude-code',
  targetVersion: LATEST,
  status: 'building',
  phase: 'verifying',
  startedAt: new Date(CLI_AGENT_CARDS_NOW - 42_000).toISOString(),
  logTail: `#6 [2/4] RUN npm install -g @anthropic-ai/claude-code@${LATEST}\n#6 9.84 added 2 packages in 9s\n#7 [3/4] RUN claude --version\n`,
}

const CLAUDE_BUILDING: ImageRow = { ...CLAUDE_BEHIND, state: 'updating', update: BUILD }

const CLAUDE_FAILED: ImageRow = {
  ...CLAUDE_BEHIND,
  update: {
    ...BUILD,
    status: 'failed',
    finishedAt: STAMP,
    error: `The new image did not report version ${LATEST}.`,
  },
}

const ANTIGRAVITY_MISSING: ImageRow = {
  cli: 'antigravity',
  image: 'cli-antigravity',
  latest: '1.12.4',
  latestCheckedAt: STAMP,
  state: 'not-built',
}

const CURSOR_CURRENT: ImageRow = {
  cli: 'cursor-agent',
  image: 'cli-cursor-agent',
  installed: '2026.12.11-6f1b2c9',
  latest: '2026.12.11-6f1b2c9',
  latestCheckedAt: STAMP,
  state: 'up-to-date',
}

const CODEX_CURRENT: ImageRow = {
  cli: 'codex',
  image: 'cli-codex',
  installed: '0.61.0',
  latest: '0.61.0',
  latestCheckedAt: STAMP,
  state: 'up-to-date',
}

const BATTERY: RunCliCapabilityCheckResponse = {
  cli: 'claude-code',
  startedAt: STAMP,
  finishedAt: '',
  probes: [
    {
      id: 'structured-output',
      label: 'Structured output',
      status: 'pass',
      score: 1,
      detail: 'Valid JSON with all 3 keys.',
      latencyMs: 4_200,
      cases: [],
    },
    {
      id: 'latency',
      label: 'Latency',
      status: 'pass',
      score: 1,
      detail: 'One-shot call took 4.6s.',
      latencyMs: 4_600,
      cases: [],
    },
  ],
  passed: 2,
  applicable: 2,
  p50LatencyMs: 4_600,
}

/** One situation the cards are shown in, the same on the web and on a phone. */
export type CliAgentCardsState = {
  id: string
  title: string
  description: string
  /** The Claude Code logins; one signed-in login with a plan window by default. */
  claude?: readonly Login[]
  /** The Claude Code image; up to date by default. */
  image?: ImageRow
  /** Docker is missing, so no image is known. */
  dockerMissing?: boolean
  /** Codex is listed too. */
  codex?: boolean
  /** The running build finishes a moment after the page opens. */
  buildEnds?: boolean
  /** How a pressed sign-in goes; `starting` leaves the press on its way. */
  signIn?: CliSignInEnding | 'starting'
  /** What is pressed once the page is up. */
  steps?: readonly SceneStep[]
  /** Shown in a phone-wide column on the web, and not listed for the phone app. */
  phoneWidth?: boolean
}

const needsReauth: readonly Login[] = [{ ...CLAUDE_LOGIN, signedIn: 'no' }]
const withWindows = (windows: CliAgentSubscriptionStatus): readonly Login[] => [
  { ...CLAUDE_LOGIN, windows },
]
const REAUTH: readonly SceneStep[] = [{ press: 'Re-authenticate' }]

type Collapsed = CliAgentCardsState & {
  /** What the same situation shows once Claude Code is opened. */
  opened: string
}

const COLLAPSED: readonly Collapsed[] = [
  {
    id: 'up-to-date',
    title: 'Up to date',
    description:
      'Claude Code’s version is muted with no update button; its one login reads Authenticated, its 7-day window and its plan. Antigravity is not built and Cursor reports no plan usage.',
    opened:
      'The chevron points down and the login lines give way to the whole card: model pickers, each login’s actions and plan fields, its models line and its capability battery.',
  },
  {
    id: 'update-available',
    title: 'Update available',
    description: 'An amber 2.1.357 → 2.1.358 and Update to 2.1.358, which runs in place.',
    image: CLAUDE_BEHIND,
    opened: 'The same update button in the header, over the whole card.',
  },
  {
    id: 'updating',
    title: 'Updating',
    description:
      'Updating… with its running time takes the button’s place; Enabled is off and the login line stays at full strength.',
    image: CLAUDE_BUILDING,
    opened:
      'The header has the busy Updating… button; the steps, the running time and the log are below it, and the rest of the card is dimmed and locked.',
  },
  {
    id: 'updated',
    title: 'Updated',
    description: 'A build seen running here finished: a green check and Updated to 2.1.358.',
    image: CLAUDE_BUILDING,
    buildEnds: true,
    opened: 'The green box says so in the card, and the header says nothing more.',
  },
  {
    id: 'update-failed',
    title: 'Update failed',
    description:
      'A red Update failed before the button, which tries again; why is its hover text, and in full in the opened card.',
    image: CLAUDE_FAILED,
    opened: 'The red box has the failure, its error and the log; the header has no badge.',
  },
  {
    id: 'start-failed',
    title: 'Update could not start',
    description:
      'Update was pressed and refused: the button is back, with the same Update failed badge and the refusal as its hover text.',
    image: CLAUDE_BEHIND,
    steps: [{ press: UPDATE }],
    opened: 'The refusal is in a red box in the card; the header has no badge.',
  },
  {
    id: 'needs-reauth',
    title: 'Needs re-auth',
    description: 'A red Needs re-auth with Re-authenticate right beside it.',
    claude: needsReauth,
    opened: 'The login’s row has the Needs re-auth badge and a green Re-authenticate.',
  },
  {
    id: 'reauth-starting',
    title: 'Re-authenticate pressed',
    description: 'The press is on its way: the button is busy at once.',
    claude: needsReauth,
    signIn: 'starting',
    steps: REAUTH,
    opened: 'The same busy button among the login’s actions.',
  },
  {
    id: 'signing-in',
    title: 'Signing in',
    description:
      'The sign-in is open: Signing in… joins the line until the login is read again. The app’s sign-in view, not drawn here, is in the scene Sign a CLI agent in.',
    claude: needsReauth,
    signIn: 'open',
    steps: REAUTH,
    opened: 'Signing in… is under the whole login.',
  },
  {
    id: 'sign-in-failed',
    title: 'Sign-in failed',
    description: 'Why is under the login it was pressed on, the full width of the card.',
    claude: needsReauth,
    signIn: 'failed',
    steps: REAUTH,
    opened: 'The same reason under the whole login.',
  },
  {
    id: 'near-limit',
    title: 'Near limit',
    description: 'Only the plan window changes: an amber ring at 94%.',
    claude: withWindows(WEEK_NEAR),
    opened: 'The same window on the login’s row.',
  },
  {
    id: 'limit-reached',
    title: 'Limit reached',
    description: 'A red ring at 100% and when it resets; no other badge.',
    claude: withWindows(WEEK_REACHED),
    opened: 'The same window on the login’s row.',
  },
  {
    id: 'limit-reset',
    title: 'Limit reset',
    description: 'The last reading is from before the reset: a muted dot and the day it reset.',
    claude: withWindows(WEEK_RESET),
    opened: 'The same window on the login’s row.',
  },
  {
    id: 'two-logins',
    title: 'Two logins',
    description:
      'A line each. Default shows because there are two to tell apart; claude-work needs signing in again and has used up its window.',
    claude: [CLAUDE_LOGIN, CLAUDE_WORK_LOGIN],
    opened: 'Both logins in full, Default on claude and Set default on claude-work.',
  },
  {
    id: 'never-checked',
    title: 'Never checked',
    description:
      'A login never checked says nothing of its sign-in; with Docker missing the version is unknown and nothing can be built.',
    claude: [{ ...CLAUDE_LOGIN, signedIn: undefined }],
    dockerMissing: true,
    opened: 'The whole card, with no sign-in badge on the login.',
  },
  {
    id: 'all-clis',
    title: 'Every CLI',
    description: 'Codex beside the other three, with two plan windows: the card is the same.',
    codex: true,
    opened: 'Claude Code open among the collapsed others.',
  },
]

/** Every situation collapsed, each again with Claude Code open, and one only an open card shows. */
export const CLI_AGENT_CARDS_STATES: readonly CliAgentCardsState[] = [
  ...COLLAPSED.map(({ opened: _opened, ...state }) => state),
  ...COLLAPSED.map(({ opened, ...state }) => ({
    ...state,
    id: `${state.id}-opened`,
    title: `${state.title}, opened`,
    description: opened,
    steps: [...(state.steps ?? []), ...expandSteps([CLAUDE])],
  })),
  {
    id: 'check-now-not-read-opened',
    title: 'Check now gave no reading, opened',
    description:
      'Check now on the Cursor login: a muted line under it says why no plan usage was read. A collapsed card does not show the line.',
    steps: [...expandSteps([CURSOR]), { press: 'Check now' }],
  },
]

const phoneWide = (id: string, from: string, title: string, description: string) => ({
  ...CLI_AGENT_CARDS_STATES.find((state) => state.id === from)!,
  id,
  title,
  description,
  phoneWidth: true,
})

/** The web card in a phone-wide column; the phone app has its own card. */
export const CLI_AGENT_CARDS_PHONE_STATES: readonly CliAgentCardsState[] = [
  phoneWide(
    'phone',
    'two-logins',
    'Phone width',
    'The chevron stays beside the name, the buttons go to a row below, and every button is 44 px high.',
  ),
  phoneWide(
    'phone-update-failed',
    'update-failed',
    'Phone width: update failed',
    'Update failed, Update to 2.1.358 and Enabled share the second row; when they do not fit, Enabled takes its own.',
  ),
  phoneWide(
    'phone-opened',
    'two-logins-opened',
    'Phone width, opened',
    'The whole card in the same column: its buttons, pickers and fields are 44 px high too.',
  ),
]

/** The press each state with a sign-in makes. */
export const CLI_AGENT_CARDS_SIGN_IN: StartCliAuthLoginData['body'] = {
  cli: 'claude-code',
  label: 'claude',
  credentialId: 'claude',
}

const signedInStatus = (authenticated: boolean): CliAuthStatus => ({
  authenticated,
  checkedAt: STAMP,
  source: 'probe',
})

/**
 * The CLI settings in `state`: the reads they make, what each press is
 * answered with, and the socket the backend's words come over.
 */
export function cliAgentCardsFixture(state: CliAgentCardsState) {
  const socket = new CliImageUpdateSocket()
  const claude = state.claude ?? [CLAUDE_LOGIN]
  const logins = [ANTIGRAVITY_LOGIN, ...claude, ...(state.codex ? [CODEX_LOGIN] : []), CURSOR_LOGIN]
  const images: ListCliImageVersionsResponse = state.dockerMissing
    ? { docker: 'missing', images: [] }
    : {
        docker: 'ok',
        images: [
          ANTIGRAVITY_MISSING,
          state.image ?? CLAUDE_CURRENT,
          ...(state.codex ? [CODEX_CURRENT] : []),
          CURSOR_CURRENT,
        ],
      }
  const signIn = state.signIn ?? 'open'
  const saved = new Map(logins.map(({ id, plan }) => [id, plan]))
  const plans = cliPlanRoutes({ ...state, signIns: logins })
  const models = plans['/api/v1/cli-runs/probe/models']!
  const routes: FixtureRoutes = {
    ...cliSignInRoutes(signIn === 'starting' ? 'open' : signIn),
    ...(signIn === 'starting'
      ? { 'POST /api/v1/cli-auth/login': () => new Promise(() => {}) }
      : {}),
    ...plans,
    '/api/v1/cli-auth-caches': () =>
      logins.map(({ id, cli, name, signedIn }) => ({
        id,
        cli,
        name,
        fileNames: [],
        createdAt: STAMP,
        updatedAt: STAMP,
        ...(saved.get(id) ? { plan: saved.get(id) } : {}),
        ...(signedIn ? { authStatus: signedInStatus(signedIn === 'yes') } : {}),
      })),
    'PATCH /api/v1/cli-auth-caches/{id}': ({ id }, _query, body) => {
      const { plan } = body as { plan?: CliPlanSignIn['plan'] | null }
      saved.set(id!, plan ?? undefined)
      return { id, plan }
    },
    '/api/v1/cli-configs/active': () => ({
      activeCli: 'claude-code',
      activeCliCredentialId: 'claude',
      enabled: { 'claude-code': true, 'cursor-agent': true, codex: true, antigravity: false },
    }),
    '/api/v1/cli-runs/subscription-windows': () =>
      logins.flatMap(({ id, cli, windows }) =>
        windows
          ? [{ cli: cli as CliTool, credentialId: id, runId: `run-${id}`, subscription: windows }]
          : [],
      ),
    '/api/v1/cli-runs/probe/models': (params, query) => ({
      ...(models(params, query) as object),
      efforts: query.get('cli') === 'claude-code' ? ['low', 'medium', 'high'] : [],
    }),
    '/api/v1/cli-runs/probe/capability': () => [BATTERY],
    'POST /api/v1/cli-runs/probe/auth': () => signedInStatus(true),
    'POST /api/v1/cli-runs/probe/plan-usage': (_params, _query, body) => {
      const login = body as Pick<CliPlanUsageReadData, 'cli' | 'credentialId'>
      const data: CliPlanUsageReadData = { ...login, outcome: 'not-reported' }
      socket.emit(CLI_PLAN_USAGE_READ_EVENT, data)
      return { ...login, joined: false }
    },
    '/api/v1/cli-images': () => images,
    'POST /api/v1/cli-images/check': () => images,
    'POST /api/v1/cli-images/update': () => {
      throw new FixtureRefusal(503, { error: 'Docker did not answer.' })
    },
  }
  const endBuild = () =>
    socket.emit('cli:image-update', {
      updateId: BUILD.updateId,
      cli: BUILD.cli,
      type: 'completed',
      event: { updateId: BUILD.updateId, installedVersion: LATEST },
    })
  return { socket, routes, endBuild }
}
