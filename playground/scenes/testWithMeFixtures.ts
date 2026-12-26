import type {
  TestSession,
  TestSessionHelper,
  TestSessionState,
  TestSessionView,
} from 'thefactory-ui/headless'

const SERVED_AT = 'http://127.0.0.1:41873'

const RUNNING: TestSession = {
  key: 'g-reminders',
  runId: 'r-reminders-be',
  status: 'running',
  startedAt: 1_763_640_000_000,
  url: SERVED_AT,
  parts: [
    {
      role: 'backend',
      project: 'demo-api',
      url: 'http://127.0.0.1:41871',
      ref: '3f9c2a1d7b04',
      sha: '3f9c2a1d7b04e5a6',
    },
    { role: 'web', project: 'demo-web', url: SERVED_AT, ref: 'HEAD', sha: '9a0b1c2d3e4f5a6b' },
  ],
  environment: 'dev',
  terms: ['reminder.service', 'reminder-schedule.controller'],
  log: {
    lines: [
      {
        role: 'backend',
        kind: 'feature',
        text: '[ReminderService] scheduled 3 reminders for user 1042',
        at: 1_763_640_004_000,
      },
      {
        role: 'web',
        kind: 'warning',
        text: 'Warning: Each child in a list should have a unique "key" prop.',
        at: 1_763_640_006_000,
      },
      {
        role: 'backend',
        kind: 'feature',
        text: '[ReminderScheduleController] PATCH /reminders/schedule 200 41ms',
        at: 1_763_640_009_000,
      },
      {
        role: 'backend',
        kind: 'error',
        text: 'ERROR [ExceptionsHandler] Cannot read properties of undefined (reading "timezone")',
        at: 1_763_640_012_000,
      },
      {
        role: 'backend',
        kind: 'feature',
        text: '[ReminderService] sent reminder 7781 via push token=[REDACTED]',
        at: 1_763_640_015_000,
      },
    ],
    errors: 1,
    warnings: 1,
    feature: 3,
    read: 412,
  },
  proof: [
    {
      id: 'p-trail-1',
      kind: 'event',
      label: 'reminder.scheduled',
      detail: '{"event":"reminder.scheduled","reminderId":7781,"at":"09:00"}',
      source: 'backend trail',
      environment: 'dev',
      at: 1_763_640_009_500,
    },
    {
      id: 'p-record-1',
      kind: 'record',
      label: 'reminders 7781',
      detail: '{"id":7781,"user_id":1042,"time":"09:00","timezone":"Europe/Warsaw","active":true}',
      source: 'Data connector · queryTable reminders',
      environment: 'dev',
      at: 1_763_640_016_000,
    },
  ],
}

const HELPER_CHAT = {
  type: 'PROJECT_TOPIC',
  projectId: 'demo-api',
  topicId: 'test-session-g-reminders',
} as TestSessionHelper['chatContext']

const helper = (over: Partial<TestSessionHelper> = {}): TestSessionHelper => ({
  chatContext: HELPER_CHAT,
  chatContextId: '/projects/demo-api/topics/test-session-g-reminders',
  status: 'gathering',
  ...over,
})

const APP_AT = 'http://127.0.0.1:41880/'

const APP_FIXTURE = 'app-fixture:tests/app-fixture.json#0123456789ab'

const NOT_UP: Partial<TestSession> = { url: undefined, parts: [] }

const appBuild = (
  part: Partial<TestSession['parts'][number]> = {},
  over: Partial<TestSession> = {},
): TestSession => ({
  ...RUNNING,
  key: 'r-shelf-app',
  runId: 'r-shelf-app',
  url: APP_AT,
  parts: [
    {
      role: 'app',
      project: 'demo-shelf',
      url: APP_AT,
      ref: '5b1e0c9d2a77',
      sha: '5b1e0c9d2a77e4f8',
      fakeData: APP_FIXTURE,
      ...part,
    },
  ],
  environment: undefined,
  terms: ['shelf-view'],
  log: { lines: [], errors: 0, warnings: 0, feature: 0, read: 6 },
  proof: [],
  ...over,
})

const view = (over: Partial<TestSessionView> = {}): TestSessionView => ({
  runId: 'r-reminders-be',
  key: 'g-reminders',
  offered: true,
  ...over,
})

/** A web app served with its project's own fake backend. */
const ON_FAKE_BACKEND: TestSession = {
  ...RUNNING,
  parts: [{ ...RUNNING.parts[1]!, fakeData: 'routes:tests/fake-backend.json#0123456789ab' }],
  environment: undefined,
  log: {
    ...RUNNING.log,
    lines: RUNNING.log.lines.filter((line) => line.role === 'web'),
    errors: 0,
    feature: 0,
  },
  proof: [],
}

/** Every state the "Test with me" block is drawn in. */
export const TEST_WITH_ME_STATES = {
  idle: { view: view() },
  starting: { view: view(), pending: 'start' },
  'just-up': {
    view: view({
      session: {
        ...RUNNING,
        log: { lines: [], errors: 0, warnings: 0, feature: 0, read: 38 },
        proof: [],
      },
    }),
  },
  running: { view: view({ session: RUNNING }) },
  stopping: { view: view({ session: RUNNING }), pending: 'stop' },
  stopped: {
    view: view({ session: { ...RUNNING, status: 'stopped', stoppedAt: 1_763_640_300_000 } }),
  },
  'run-ended': {
    view: view({
      offered: false,
      reason: 'This run has ended, so a test session cannot start for it.',
      session: {
        ...RUNNING,
        status: 'stopped',
        stoppedAt: 1_763_640_300_000,
        problem: 'The run ended, so it was stopped.',
      },
    }),
  },
  failed: {
    view: view({
      session: {
        ...RUNNING,
        status: 'failed',
        url: undefined,
        parts: [],
        stoppedAt: 1_763_640_060_000,
        problem: "'backend' did not start, so nothing is served: nest build exited with 1",
        log: { lines: [], errors: 0, warnings: 0, feature: 0, read: 0 },
        proof: [],
      },
    }),
  },
  'start-refused': {
    view: view(),
    error: 'This run has ended, so a test session cannot start for it.',
  },
  'helper-gathering': { view: view({ session: { ...RUNNING, helper: helper() } }) },
  'helper-not-started': {
    view: view({
      session: {
        ...RUNNING,
        helper: helper({
          status: 'not-started',
          problem: 'No agent to start: add an API model, or sign in to a CLI in Settings.',
        }),
      },
    }),
  },
  'helper-stopped': {
    view: view({
      session: {
        ...RUNNING,
        status: 'stopped',
        stoppedAt: 1_763_640_300_000,
        helper: helper({ status: 'stopped' }),
      },
    }),
  },
  'no-data-environment': {
    view: view({ session: { ...RUNNING, environment: undefined, proof: [] } }),
  },
  'fake-backend': { view: view({ session: ON_FAKE_BACKEND }) },
  'open-elsewhere': { view: view({ session: ON_FAKE_BACKEND }) },
  'open-pressed': { view: view({ session: ON_FAKE_BACKEND }), opening: true },
  'open-refused': {
    view: view({ session: ON_FAKE_BACKEND }),
    error: 'The app didn’t open: its server didn’t answer.',
  },
  'fake-backend-stopped': {
    view: view({
      session: { ...ON_FAKE_BACKEND, status: 'stopped', stoppedAt: 1_763_640_300_000 },
    }),
  },
  'app-idle': { view: view({ appBuild: { fakeData: APP_FIXTURE } }) },
  'app-starting': {
    view: view({
      appBuild: { fakeData: APP_FIXTURE },
      session: appBuild({}, { ...NOT_UP, status: 'starting' }),
    }),
  },
  'app-failed': {
    view: view({
      appBuild: { fakeData: APP_FIXTURE },
      session: appBuild(
        {},
        { ...NOT_UP, status: 'failed', problem: 'The App’s folder is missing at 5b1e0c9d2a77.' },
      ),
    }),
  },
  'app-fixture-refused': {
    view: view({
      appBuild: { problem: 'tests/app-fixture.json: states.crowded must be a JSON object.' },
    }),
  },
  'app-fixtures': { view: view({ session: appBuild() }) },
  'app-fixtures-state': { view: view({ session: appBuild({ fakeDataState: 'crowded' }) }) },
  'app-fixtures-stopped': {
    view: view({
      session: appBuild({}, { status: 'stopped', stoppedAt: 1_763_640_300_000 }),
    }),
  },
  'app-no-fixture': { view: view({ session: appBuild({ fakeData: 'app-fixture:none' }) }) },
} satisfies Record<string, TestSessionState>

export type TestWithMeState = keyof typeof TEST_WITH_ME_STATES
