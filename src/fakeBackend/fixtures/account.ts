import type {
  CliConfigsActiveState,
  GetDbDockerDiskResponse,
  GetDbHealthResponse,
  GetKnowledgeEvaluationSettingsResponse,
  GetProjectStorageUsageResponse,
  GetStorageUsageResponse,
  GroupNoteSummary,
  ListGroupStoriesResponse,
  OverseerState,
  ProjectNoteSummary,
  RecordingSiteState,
  SignInSessionState,
  StartCliAuthLoginData,
  RedactedCliAuthCacheEntry,
  RedactedGitCredentialEntry,
  RedactedWebSearchKeyEntry,
  TestsResult,
} from '../../headless/api/generated/types.gen'
import { FAKE_GROUP_ID, FAKE_PROJECT_ID, FAKE_PROJECTS, MEMBERS } from './projects'
import { FAKE_STAMP } from './stamps'
import { MOVED_STORY, MOVED_TARGET_STORY, STORY } from './stories'

export const FAKE_OVERSEER: OverseerState = {
  path: '/fake/overseer',
  hasRemote: false,
  projectCount: FAKE_PROJECTS.length,
  isEmpty: false,
  setupCompleted: true,
}

export const FAKE_GIT_CREDENTIALS: RedactedGitCredentialEntry[] = [
  {
    id: 'git-1',
    name: 'Fake GitHub',
    username: 'fake-user',
    email: 'fake@example.invalid',
    host: 'github.com',
    ...FAKE_STAMP,
    hasToken: true,
    hasRefreshToken: false,
  },
]

export const FAKE_WEB_SEARCH_KEYS: RedactedWebSearchKeyEntry[] = [
  { provider: 'exa', ...FAKE_STAMP, hasApiKey: true },
]

/** The person's recording sites: none signed in to, as on a fresh backend. */
export const FAKE_RECORDING_SITES: RecordingSiteState[] = [
  { id: 'loom', name: 'Loom', state: 'unknown', signingIn: false },
]

/** The session a fake recording site's sign-in answers with. No browser runs behind it, so its page never shows. */
export function fakeRecordingSignIn(site: RecordingSiteState): SignInSessionState {
  return {
    id: `fake-sign-in-${site.id}`,
    kind: 'recording-site',
    subject: site.id,
    title: `Sign in to ${site.name}`,
    status: 'open',
    surface: { kind: 'browser' },
    startedAt: '2026-01-05T09:00:00.000Z',
    expiresAt: '2026-01-05T09:15:00.000Z',
  }
}

const FAKE_CLI_SIGN_IN_TITLE: Record<string, string> = {
  'claude-code': 'Sign in to Claude Code',
  'cursor-agent': 'Sign in to Cursor',
  codex: 'Sign in to Codex',
}

/**
 * The session a fake CLI agent's sign-in answers with, as the backend's own
 * prompt for that CLI reads: Claude Code asks for a code back, the others show
 * one to enter on the page. No command runs behind it, so it never finishes.
 */
export function fakeCliSignIn({
  cli,
  credentialId,
}: StartCliAuthLoginData['body']): SignInSessionState {
  const subject = credentialId ?? cli
  return {
    id: `fake-sign-in-cli-${subject}`,
    kind: 'cli-login',
    subject,
    title: FAKE_CLI_SIGN_IN_TITLE[cli] ?? `Sign in to ${cli}`,
    status: 'open',
    surface:
      cli === 'claude-code'
        ? {
            kind: 'prompt',
            message: 'Sign in on the page. If it shows a code, paste it here.',
            url: 'https://auth.cli.example/sign-in',
            input: { label: 'Code' },
          }
        : {
            kind: 'prompt',
            message: 'Sign in on the page, then enter this code there.',
            url: 'https://auth.cli.example/device',
            code: 'FAKE-1234',
          },
    startedAt: '2026-01-05T09:00:00.000Z',
    expiresAt: '2026-01-05T09:15:00.000Z',
  }
}

/**
 * The session a fake GitHub sign-in answers with, for a git credential or the
 * overseer, as the backend's own prompt reads: the authorize page to open in the
 * person's own browser, the address it ended up on as the way back, and a code
 * instead. No provider comes back to it, so it never ends.
 */
export function fakeGithubSignIn(subject: 'git-credential' | 'bootstrap'): SignInSessionState {
  return {
    id: `fake-sign-in-github-${subject}`,
    kind: 'github',
    subject,
    title: 'Sign in to GitHub',
    status: 'open',
    surface: {
      kind: 'prompt',
      message: 'Finish signing in in your browser.',
      url: `https://github.example/login/oauth/authorize?state=fake-github-${subject}`,
      input: { label: 'Paste the address your browser ended up on', fallback: true },
      alternative: 'Use a code instead',
    },
    startedAt: '2026-01-05T09:00:00.000Z',
    expiresAt: '2026-01-05T09:15:00.000Z',
  }
}

export const FAKE_CLI_AUTH_CACHES: RedactedCliAuthCacheEntry[] = [
  {
    id: 'cli-1',
    name: 'Fake Claude Code',
    cli: 'claude-code',
    ...FAKE_STAMP,
    fileNames: [],
  },
  {
    id: 'cli-2',
    name: 'Fake Cursor Agent',
    cli: 'cursor-agent',
    ...FAKE_STAMP,
    fileNames: [],
  },
  {
    id: 'cli-3',
    name: 'Fake Codex',
    cli: 'codex',
    ...FAKE_STAMP,
    fileNames: [],
  },
  {
    id: 'cli-4',
    name: 'Fake Antigravity',
    cli: 'antigravity',
    ...FAKE_STAMP,
    fileNames: [],
  },
  {
    id: 'cli-5',
    name: 'Second Codex',
    cli: 'codex',
    ...FAKE_STAMP,
    fileNames: [],
  },
]

export const FAKE_CLI_STATE: CliConfigsActiveState = {
  activeCli: 'claude-code',
  activeCliCredentialId: 'cli-1',
  enabled: { 'claude-code': true, 'cursor-agent': true, codex: true, antigravity: true },
  defaultModel: {
    'claude-code': 'claude-sonnet-5-5',
    antigravity: 'gemini-4-hydrogen-medium',
    codex: 'gpt-5.3-codex',
    'cursor-agent': 'composer-2.5',
  },
}

export { FAKE_CLI_IMAGES } from './cliImages'

export const FAKE_TESTS_RESULT: TestsResult = {
  status: 'fail',
  tests: [
    {
      filePath: 'src/chats/chatsUtils.test.ts',
      status: 'ok',
      summary: { total: 2, passed: 2, failed: 0, skipped: 0, durationMs: 40 },
      passes: [],
      failures: [],
      skips: [],
    },
  ],
  summary: { total: 3, passed: 2, failed: 1, skipped: 0, durationMs: 90 },
}

export const FAKE_TEST_PATHS = ['src/chats/chatsUtils.test.ts', 'src/git/gitUtils.test.ts']

const NOTE = { kind: 'note', access: 'open', author: 'user', ...FAKE_STAMP } as const

export const FAKE_PROJECT_NOTES: ProjectNoteSummary[] = [
  { ...NOTE, id: 'note-1', projectId: FAKE_PROJECT_ID, label: 'Release steps' },
  {
    ...NOTE,
    id: 'note-2',
    projectId: FAKE_PROJECT_ID,
    label: 'Staging login',
    kind: 'secret',
    access: 'ask',
    description: 'A secret note: its value stays behind a reveal.',
  },
]

export const FAKE_GROUP_NOTES: GroupNoteSummary[] = [
  { ...NOTE, id: 'gnote-1', label: 'Team conventions', groupId: FAKE_GROUP_ID },
]

export const FAKE_GROUP_STORIES: ListGroupStoriesResponse = [
  {
    id: 'group-story-1',
    groupId: FAKE_GROUP_ID,
    groupTitle: 'Overseer',
    title: STORY.title,
    description: STORY.description,
    parts: [{ projectId: FAKE_PROJECT_ID, storyId: STORY.id }],
    partViews: [
      {
        projectId: FAKE_PROJECT_ID,
        projectTitle: MEMBERS[0]?.title ?? FAKE_PROJECT_ID,
        storyId: STORY.id,
        storyTitle: STORY.title,
        status: 'in_progress',
        featuresDone: 1,
        featuresTotal: STORY.features.length,
        needs: [],
        step: 1,
        features: STORY.features.map(({ id, title, status }) => ({ id, title, status })),
      },
    ],
    linkViews: [],
    steps: [[STORY.id]],
    problems: [],
    status: 'in_progress',
    ...FAKE_STAMP,
  },
  {
    id: 'group-story-moved',
    groupId: FAKE_GROUP_ID,
    groupTitle: 'Overseer',
    title: 'Video in its own package',
    description: 'Recording, trimming and joining videos move into a package of their own.',
    parts: [
      { projectId: 'thefactory-ui', storyId: MOVED_STORY.id },
      { projectId: 'thefactory-backend', storyId: MOVED_TARGET_STORY.id },
    ],
    partViews: [
      {
        projectId: 'thefactory-ui',
        projectTitle: 'TheFactory UI',
        storyId: MOVED_STORY.id,
        storyTitle: MOVED_STORY.title,
        status: MOVED_STORY.status,
        featuresDone: 1,
        featuresTotal: MOVED_STORY.features.length,
        needs: [],
        step: 1,
        features: MOVED_STORY.features.map(({ id, title, status }) => ({ id, title, status })),
      },
      {
        projectId: 'thefactory-backend',
        projectTitle: 'TheFactory Backend',
        storyId: MOVED_TARGET_STORY.id,
        storyTitle: MOVED_TARGET_STORY.title,
        status: MOVED_TARGET_STORY.status,
        featuresDone: 0,
        featuresTotal: MOVED_TARGET_STORY.features.length,
        needs: [],
        step: 1,
        features: MOVED_TARGET_STORY.features.map(({ id, title, status }) => ({
          id,
          title,
          status,
        })),
      },
    ],
    linkViews: [],
    steps: [[MOVED_STORY.id, MOVED_TARGET_STORY.id]],
    problems: [],
    status: 'in_progress',
    ...FAKE_STAMP,
  },
]

const NO_STORAGE = {
  designBytes: 0,
  evidenceBytes: 0,
  uiTestBytes: 0,
  mobileTestBytes: 0,
  totalBytes: 0,
}

const STANDING = { totalBytes: 0, thresholdBytes: 10_000_000_000, over: false }

export const FAKE_STORAGE_USAGE: GetStorageUsageResponse = { ...STANDING, projects: [] }

export const fakeProjectStorageUsage = (projectId: string): GetProjectStorageUsageResponse => ({
  projectId,
  usage: NO_STORAGE,
  standing: STANDING,
})

export const FAKE_DB_HEALTH: GetDbHealthResponse = {
  configured: false,
  connected: false,
  initialized: false,
  phase: 'unconfigured',
  docker: { installed: true, running: true },
}

export const FAKE_DOCKER_DISK: GetDbDockerDiskResponse = {
  usedBytes: 36_000_000_000,
  allocatedBytes: 64_000_000_000,
  reclaimableBytes: 12_500_000_000,
  resize: { currentGb: 64, maxGb: 164 },
  resizing: false,
}

export const FAKE_KNOWLEDGE_EVALUATION: GetKnowledgeEvaluationSettingsResponse = {
  available: false,
  defaults: null,
  tabDefaults: { preset: 'default', promptMode: 'neutral', buildMode: 'heuristic', concurrency: 2 },
  choices: {
    stages: ['smoke'],
    presets: ['default'],
    capabilities: [],
    fixtures: [],
    promptModes: ['neutral'],
    buildModes: ['heuristic'],
    clis: ['claude-code'],
    concurrencyMax: 2,
  },
}
