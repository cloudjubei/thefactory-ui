import type {
  DeploymentRecipe,
  DeploymentRun,
  DeploymentSignInNeed,
  DeploymentStep,
} from 'thefactory-tools/types'
import { DEPLOYMENT_AWS_SIGN_IN_NEEDED, DEPLOYMENT_PUSH_MOVED } from 'thefactory-tools/constants'
import {
  deploymentGroupPageView,
  deploymentGroupRunStacks,
  deploymentProblemsByStep,
  deploymentProjectPageView,
  deploymentRevealKey,
  deploymentRunView,
  deploymentStepEditorViews,
  NO_LAUNCH_AGENT_PICK,
  type DeploymentGroupRunRecord,
  type DeploymentReleasePick,
  type DeploymentNotStarted,
  type DeploymentRestartPicks,
  type DeploymentRevealState,
  type DeploymentSignInAsk,
  type DeploymentRunActions,
  type DeploymentStartPicks,
  type LaunchModelChipSlot,
  type UseDeploymentRecipeDraft,
  type UseGroupDeployment,
  type UseProjectDeployment,
} from 'thefactory-ui/headless'
import {
  CARRY_ON_ASKED,
  FAILED_OPTIONAL,
  FAILED_REQUIRED,
  PAST,
  WAITING_CONFIRM,
  WAITING_STAGING,
} from '../../src/fakeBackend/fixtures/deploymentRuns'
import {
  FAKE_AMPLIFY_JOB_ID,
  FAKE_AMPLIFY_RELEASE_STEPS,
  FAKE_AMPLIFY_URL,
  FAKE_DEPLOY_AT,
  FAKE_DEPLOY_SHA,
  FAKE_RELEASE_NO_TESTS_STEPS,
  FAKE_RELEASE_STEPS,
  FAKE_SLACK_CHANNEL,
  FAKE_SLACK_DEPLOY_LINE,
  FAKE_SLACK_PERMALINK,
  FAKE_STEP_OUTPUT,
  fakeAttempt,
  fakeEndedRun,
  fakeRecipe,
} from '../../src/fakeBackend/fixtures/deployments'

const noop = () => {}
const resolved = async () => true

/** The moment the scenes are drawn at: half an hour into the fake's deployments. */
export const DEPLOY_NOW = FAKE_DEPLOY_AT + 30 * 60_000

export const RELEASE_RECIPE = fakeRecipe(FAKE_RELEASE_STEPS)
export const NO_TESTS_RECIPE = fakeRecipe(FAKE_RELEASE_NO_TESTS_STEPS)

/** A run at work on `stepId`, its output streaming in. */
export function runningAt(
  steps: DeploymentStep[],
  stepId: string,
  over: Partial<DeploymentRun> = {},
): DeploymentRun {
  const at = steps.findIndex((s) => s.id === stepId)
  const run = fakeEndedRun({
    id: `running-${stepId}`,
    projectId: 'thefactory-tools',
    title: 'TheFactory Tools',
    steps,
    createdAt: FAKE_DEPLOY_AT,
    endAt: at,
    skipped: steps.some((s) => s.id === 'slack-tests') ? ['slack-tests'] : [],
  })
  const { endedAt: _open, ...attempt } = fakeAttempt(stepId, FAKE_DEPLOY_AT + 26 * 60_000)
  return {
    ...run,
    status: 'running',
    steps: { ...run.steps, [stepId]: { status: 'running', attempts: [attempt] } },
    ...over,
  }
}

export const RUNNING = runningAt(FAKE_RELEASE_STEPS, 'ci-dev')
export const DONE = fakeEndedRun({
  id: 'done',
  projectId: 'thefactory-tools',
  title: 'TheFactory Tools',
  steps: FAKE_RELEASE_STEPS,
  createdAt: FAKE_DEPLOY_AT - 60 * 60_000,
  skipped: ['slack-tests'],
})
export const STOPPED = fakeEndedRun({
  id: 'stopped',
  projectId: 'thefactory-tools',
  title: 'TheFactory Tools',
  steps: FAKE_RELEASE_STEPS,
  createdAt: FAKE_DEPLOY_AT - 2 * 60 * 60_000,
  endAt: 6,
  ending: 'stopped',
})

export const AMPLIFY_RECIPE = fakeRecipe(FAKE_AMPLIFY_RELEASE_STEPS)

const DEPLOY_STEP = 'deploy-main'
const DEPLOY_STARTED = FAKE_DEPLOY_AT + 24 * 60_000

/** A release whose last step, the Amplify deploy of main, is where `over` leaves it. */
function amplifyRunAt(id: string, over: (run: DeploymentRun) => void): DeploymentRun {
  const run = fakeEndedRun({
    id,
    projectId: 'overseer-local',
    title: 'Overseer Desktop',
    steps: FAKE_AMPLIFY_RELEASE_STEPS,
    createdAt: FAKE_DEPLOY_AT,
    endAt: FAKE_AMPLIFY_RELEASE_STEPS.length - 1,
  })
  over(run)
  return run
}

/** The deploy's Amplify job still running: the run waits on it, Deploying. */
export const DEPLOY_WAITING = amplifyRunAt('deploy-waiting', (run) => {
  run.status = 'running'
  run.steps[DEPLOY_STEP] = {
    status: 'waiting',
    attempts: [
      {
        startedAt: DEPLOY_STARTED,
        logBytes: 0,
        sha: FAKE_DEPLOY_SHA,
        deploy: {
          state: 'pending',
          url: FAKE_AMPLIFY_URL,
          jobId: FAKE_AMPLIFY_JOB_ID,
          status: 'RUNNING',
        },
      },
    ],
  }
})

/** The deploy passed and its Slack message was seen, linked on the step. */
export const DEPLOY_PASSED = amplifyRunAt('deploy-passed', (run) => {
  run.status = 'succeeded'
  run.cursor = FAKE_AMPLIFY_RELEASE_STEPS.length
  run.steps[DEPLOY_STEP] = {
    status: 'passed',
    attempts: [
      {
        startedAt: DEPLOY_STARTED,
        endedAt: DEPLOY_STARTED + 4 * 60_000 + 12_000,
        logBytes: 0,
        sha: FAKE_DEPLOY_SHA,
        summary: `Amplify job ${FAKE_AMPLIFY_JOB_ID} deployed.`,
        deploy: {
          state: 'passed',
          url: FAKE_AMPLIFY_URL,
          jobId: FAKE_AMPLIFY_JOB_ID,
          status: 'SUCCEED',
        },
        slack: {
          channel: FAKE_SLACK_CHANNEL,
          state: 'found',
          permalink: FAKE_SLACK_PERMALINK,
          line: FAKE_SLACK_DEPLOY_LINE,
        },
      },
    ],
  }
})

/** The deploy's Amplify job failed: the step fails with the job and its link. */
export const DEPLOY_FAILED = amplifyRunAt('deploy-failed', (run) => {
  run.status = 'failed'
  run.steps[DEPLOY_STEP] = {
    status: 'failed',
    attempts: [
      {
        startedAt: DEPLOY_STARTED,
        endedAt: DEPLOY_STARTED + 3 * 60_000,
        logBytes: 0,
        sha: FAKE_DEPLOY_SHA,
        error: `Amplify job ${FAKE_AMPLIFY_JOB_ID} on main ended FAILED: ${FAKE_AMPLIFY_URL}`,
        deploy: {
          state: 'failed',
          url: FAKE_AMPLIFY_URL,
          jobId: FAKE_AMPLIFY_JOB_ID,
          status: 'FAILED',
        },
      },
    ],
  }
})

/** The deploy check found no AWS sign-in: it holds, waiting for one, and carries on by itself. */
export const DEPLOY_SIGN_IN = amplifyRunAt('deploy-sign-in', (run) => {
  run.status = 'running'
  run.signIn = {
    provider: 'aws',
    kind: 'waiting',
    reason: DEPLOYMENT_AWS_SIGN_IN_NEEDED,
    askedAt: DEPLOY_STARTED,
  }
  run.steps[DEPLOY_STEP] = {
    status: 'waiting',
    attempts: [
      {
        startedAt: DEPLOY_STARTED,
        logBytes: 0,
        sha: FAKE_DEPLOY_SHA,
        needsSignIn: 'aws',
        signInHeldSince: DEPLOY_STARTED,
      },
    ],
  }
})

/** Waiting at the merge into main with the AWS sign-in ending before the deploy check after it. */
export const ENDING_SOON = amplifyRunAt('ending-soon', (run) => {
  const at = run.recipe.steps.findIndex((s) => s.id === 'merge-main')
  run.cursor = at
  run.status = 'awaiting-confirmation'
  for (const step of run.recipe.steps.slice(at))
    run.steps[step.id] = { status: 'pending', attempts: [] }
  run.steps['merge-main'] = {
    status: 'waiting',
    attempts: [{ startedAt: DEPLOY_STARTED, logBytes: 0, sha: FAKE_DEPLOY_SHA }],
  }
  run.pendingConfirmation = {
    stepId: 'merge-main',
    what: 'Merges staging into main and pushes main to GitHub.',
    branch: 'main',
    sha: FAKE_DEPLOY_SHA,
    commits: [{ sha: FAKE_DEPLOY_SHA, subject: 'Release v4.18.0' }],
  }
  run.signIn = {
    provider: 'aws',
    kind: 'ending-soon',
    reason: 'Your AWS sign-in ends soon and a deploy check is still ahead. Sign in to AWS again.',
    endsAt: DEPLOY_NOW + 20 * 60_000,
    askedAt: DEPLOY_NOW,
  }
})

/** The sign-in a start of the Amplify release asks for first. */
export const START_NEED: DeploymentSignInNeed = {
  provider: 'aws',
  reason: 'Sign in to AWS to start: this deployment checks its deploy there.',
  neededUntil: DEPLOY_NOW + 45 * 60_000,
}

export const START_ASK: DeploymentSignInAsk = {
  need: START_NEED,
  start: {
    kind: 'project',
    projectId: 'overseer-local',
    title: 'Overseer Desktop',
    skipStepIds: [],
    agent: {},
  },
}

/** An agent fixing the failing Slack tests, its run known. */
export const FIXING = runningAt(FAKE_RELEASE_STEPS, 'slack-tests', { skippedStepIds: [] })
FIXING.steps['slack-tests']!.attempts[0]!.fixing = {
  round: 1,
  agentRunId: 'fixer-run-1',
  startedAt: DEPLOY_NOW - 4 * 60_000,
}

/** What the fixer has said so far, as its chat holds it. */
export const FIXER_CHAT = {
  context: { type: 'AGENT_RUN_TASK', projectId: 'thefactory-tools', agentRunId: 'fixer-run-1' },
  messages: [
    {
      role: 'user',
      content: 'A deployment ran `npm run prepare_slack_tests` on dev and it failed…',
    },
    {
      role: 'assistant',
      content:
        'The failure is in src/slack/digest.spec.ts: the digest sorts channels by name, the test expects them by activity.',
    },
    {
      role: 'assistant',
      content: 'Sorting by last activity in buildDigest, then running the spec again.',
    },
  ],
}

/** The Slack tests failed on something outside the code: the fixer said what, and the step needs the person. */
export const ENVIRONMENT_FAILED = runningAt(FAKE_RELEASE_STEPS, 'slack-tests', {
  id: 'environment-failed',
  status: 'failed',
  skippedStepIds: [],
})
ENVIRONMENT_FAILED.steps['slack-tests'] = {
  status: 'failed',
  attempts: [
    {
      ...fakeAttempt('slack-tests', DEPLOY_NOW - 6 * 60_000),
      exitCode: 2,
      environment: 'nothing answers at 127.0.0.1:3000 (compass-be)',
      error: 'Needs you: nothing answers at 127.0.0.1:3000 (compass-be)',
      agentRunIds: ['fixer-run-2'],
    },
  ],
}

/** The Slack tests need TheFactory Backend running: Overseer starts it from its own clone first. */
export const NEEDS_RUNNING_STEPS: DeploymentStep[] = FAKE_RELEASE_STEPS.map((s) =>
  s.id === 'slack-tests'
    ? { ...s, needsRunning: [{ projectId: 'thefactory-backend', url: 'http://127.0.0.1:3000' }] }
    : s,
)

export const STARTING_NEEDED = runningAt(NEEDS_RUNNING_STEPS, 'slack-tests', {
  id: 'starting-needed',
  skippedStepIds: [],
})
STARTING_NEEDED.steps['slack-tests']!.attempts[0]!.starting = {
  projectId: 'thefactory-backend',
  url: 'http://127.0.0.1:3000',
}

/** CI on dev failed: Playwright ran while the backend it tests against was mid-deploy. */
export const CI_FAILED = runningAt(FAKE_RELEASE_STEPS, 'ci-dev', {
  id: 'ci-failed',
  status: 'failed',
})
CI_FAILED.steps['ci-dev'] = {
  status: 'failed',
  attempts: [
    {
      ...fakeAttempt('ci-dev', DEPLOY_NOW - 9 * 60_000),
      sha: FAKE_DEPLOY_SHA,
      error: 'CI failed on dev: Playwright (failure) https://ci/pw.',
      ci: {
        state: 'failed',
        runs: [
          { name: 'lint', url: 'https://ci/lint', conclusion: 'success' },
          { name: 'Playwright', url: 'https://ci/pw', conclusion: 'failure' },
        ],
      },
    },
  ],
}

/** Carry on asked once at the failed CI: the second press goes on to the merge into staging. */
export const CI_CARRY_ASKED: DeploymentRun = {
  ...CI_FAILED,
  id: 'ci-carry-asked',
  pendingSkip: {
    stepId: 'ci-dev',
    error: 'CI failed on dev: Playwright (failure) https://ci/pw.',
    next: 'Merge dev into staging',
    askedAt: DEPLOY_NOW,
  },
}

/** The editor on a deploy step: its app, region, branch and Slack channel. */
export const DEPLOY_EDIT_STEPS: DeploymentStep[] = FAKE_AMPLIFY_RELEASE_STEPS.slice(-3)

/** An Android app's build: a test and an event APK, each built by its own gradle step. */
export const ANDROID_STEPS: DeploymentStep[] = [
  { id: 'checkout', kind: 'checkout', branch: 'develop' },
  {
    id: 'test-apk',
    kind: 'command',
    label: 'Build test APK',
    command: './gradlew assembleTestRelease',
    outputs: ['app/build/outputs/apk/test/release/*.apk'],
  },
  {
    id: 'event-apk',
    kind: 'command',
    label: 'Build event APK',
    command: './gradlew assembleEventRelease',
    outputs: ['app/build/outputs/apk/event/release/*.apk'],
  },
]

export const ANDROID_RECIPE = fakeRecipe(ANDROID_STEPS)

const ANDROID_CLONE = '/Users/me/.overseer/runtime/deployments/android-app/repo'

const apk = (flavor: string, sizeBytes: number) => {
  const path = `app/build/outputs/apk/${flavor}/release/app-${flavor}-release.apk`
  return { path, absolutePath: `${ANDROID_CLONE}/${path}`, sizeBytes, modifiedAt: DEPLOY_NOW }
}

/** The Android build done: each build step lists the APK it built. */
export const ANDROID_BUILT: DeploymentRun = (() => {
  const run = fakeEndedRun({
    id: 'android-built',
    projectId: 'android-app',
    title: 'Android app',
    steps: ANDROID_STEPS,
    createdAt: FAKE_DEPLOY_AT,
  })
  run.steps['test-apk']!.attempts[0]!.outputs = [apk('test', 146_800_640)]
  run.steps['event-apk']!.attempts[0]!.outputs = [apk('event', 151_200_000)]
  return run
})()

/** The event APK was rebuilt by a newer deployment since: showing it is refused on its line. */
export const ANDROID_REBUILT_REVEALS: Record<string, DeploymentRevealState> = {
  [deploymentRevealKey(
    ANDROID_BUILT.id,
    'event-apk',
    'app/build/outputs/apk/event/release/app-event-release.apk',
  )]: { error: 'Rebuilt since — open the newest deployment’s build.' },
  [deploymentRevealKey(
    ANDROID_BUILT.id,
    'test-apk',
    'app/build/outputs/apk/test/release/app-test-release.apk',
  )]: { shown: true },
}

/** The Android build with a version bump first: optional, so the start form can turn it off. */
export const ANDROID_BUMP_STEPS: DeploymentStep[] = [
  ANDROID_STEPS[0]!,
  {
    id: 'bump',
    kind: 'bump-version',
    label: 'Bump version',
    branch: 'develop',
    optional: true,
    targets: [
      {
        label: 'App',
        file: 'app/build.gradle',
        versionKey: 'versionName',
        buildKey: 'versionCode',
        format: 'gradle',
      },
    ],
  },
  ...ANDROID_STEPS.slice(1),
]

export const ANDROID_BUMP_RECIPE = fakeRecipe(ANDROID_BUMP_STEPS)

const bumpRun = (id: string, endAt: number, ending?: 'failed') =>
  fakeEndedRun({
    id,
    projectId: 'android-app',
    title: 'Android app',
    steps: ANDROID_BUMP_STEPS,
    createdAt: FAKE_DEPLOY_AT,
    endAt,
    ...(ending ? { ending, error: DEPLOYMENT_PUSH_MOVED('develop') } : {}),
  })

/** The run stopped at the bump, asking which version this build is. */
export const VERSION_ASKING: DeploymentRun = (() => {
  const run = bumpRun('version-asking', 1)
  run.status = 'awaiting-confirmation'
  run.steps.bump = { status: 'waiting', attempts: [fakeAttempt('bump', DEPLOY_NOW - 60_000)] }
  run.pendingVersion = {
    stepId: 'bump',
    branch: 'develop',
    targets: [{ label: 'App', version: '5.16.13', build: 115, next: '5.16.14', nextBuild: 116 }],
    askedAt: DEPLOY_NOW - 60_000,
  }
  return run
})()

/** The bump done: its line says what it moved to, and each build its file. */
export const VERSION_BUMPED: DeploymentRun = (() => {
  const run = bumpRun('version-bumped', ANDROID_BUMP_STEPS.length)
  run.steps.bump!.attempts[0]!.versions = [
    { label: 'App', from: '5.16.13', to: '5.16.14', buildFrom: 115, buildTo: 116 },
  ]
  run.steps['test-apk']!.attempts[0]!.outputs = [apk('test', 146_800_640)]
  run.steps['event-apk']!.attempts[0]!.outputs = [apk('event', 151_200_000)]
  return run
})()

/** Someone pushed to the branch between the checkout and the bump's push: refused, retried from the checkout. */
export const VERSION_PUSH_REFUSED: DeploymentRun = (() => {
  const run = bumpRun('version-push-refused', 1, 'failed')
  run.steps.bump!.attempts[0]!.versions = [
    { label: 'App', from: '5.16.13', to: '5.16.14', buildFrom: 115, buildTo: 116 },
  ]
  return run
})()

const actions = (
  reveals: Readonly<Record<string, DeploymentRevealState>> = {},
): DeploymentRunActions => ({
  confirm: resolved,
  retry: resolved,
  answerVersion: resolved,
  askCarryOn: resolved,
  carryOn: resolved,
  requestStop: noop,
  cancelStop: noop,
  confirmStop: resolved,
  openStep: noop,
  logOf: (_runId, stepId) => FAKE_STEP_OUTPUT[stepId] ?? '',
  revealOutput: resolved,
  revealOf: (runId, stepId, path) => reveals[deploymentRevealKey(runId, stepId, path)],
  acting: () => false,
  dismissError: noop,
  toggleRestartSkip: noop,
  restart: resolved,
  dismissSignInAsk: noop,
})

const chipSlot: LaunchModelChipSlot = {
  model: NO_LAUNCH_AGENT_PICK.model,
  onPick: noop,
  cli: undefined,
  onPickCli: noop,
  api: false,
  onPickApi: noop,
  effort: undefined,
  onPickEffort: noop,
}

/** A project's page as its hook hands it, from fixed runs. */
export function projectDeployment(input: {
  recipe: DeploymentRecipe | null
  runs?: DeploymentRun[]
  skips?: string[]
  restartSkips?: string[]
  signInAsk?: DeploymentSignInAsk
  stopAsked?: string
  error?: string
  release?: DeploymentReleasePick
  onRelease?: (patch: Partial<DeploymentReleasePick>) => void
  reveals?: Readonly<Record<string, DeploymentRevealState>>
}): UseProjectDeployment {
  const runs = input.runs ?? []
  const stopRun = runs.find((r) => r.id === input.stopAsked)
  return {
    ...actions(input.reveals),
    loaded: true,
    error: input.error ?? null,
    page: deploymentProjectPageView({
      recipe: input.recipe,
      runs,
      skips: input.skips ?? [],
      ...(input.restartSkips ? { restartSkips: input.restartSkips } : {}),
      ...(input.signInAsk ? { signInAsk: input.signInAsk } : {}),
      titles: Object.fromEntries(GROUP_PROJECTS.map((p) => [p.id, p.title])),
      now: DEPLOY_NOW,
      ...(input.release ? { release: input.release } : {}),
    }),
    steps: input.recipe?.steps ?? [],
    recipeProblems: [],
    savingRecipe: false,
    saveRecipe: resolved,
    clearRecipeProblems: noop,
    toggleSkip: noop,
    setRelease: input.onRelease ?? noop,
    modelChip: chipSlot,
    start: resolved,
    stopAsked: stopRun ? deploymentRunView(stopRun, DEPLOY_NOW) : undefined,
    runView: (runId) => {
      const run = runs.find((r) => r.id === runId)
      return run ? deploymentRunView(run, DEPLOY_NOW) : undefined
    },
    neededProjects: GROUP_PROJECTS.slice(1),
  }
}

/** The recipe editor, open on `steps` with `problems` the backend refused them with. */
export function recipeDraft(
  steps: DeploymentStep[] | undefined,
  problems: string[] = [],
): UseDeploymentRecipeDraft {
  const sorted = deploymentProblemsByStep(problems)
  return {
    editing: steps !== undefined,
    steps: deploymentStepEditorViews(steps ?? [], sorted.steps),
    recipeProblems: sorted.recipe,
    saving: false,
    begin: noop,
    cancel: noop,
    add: noop,
    remove: noop,
    move: noop,
    setKind: noop,
    setField: noop,
    setFlag: noop,
    neededProjects: GROUP_PROJECTS.slice(1),
    addNeed: noop,
    removeNeed: noop,
    setNeed: noop,
    save: async () => {},
  }
}

/** A draft the backend refused: a push before any checkout, a merge missing where from. */
export const REFUSED_STEPS: DeploymentStep[] = [
  { id: 'push-dev', kind: 'push', branch: 'dev', confirm: true },
  { id: 'checkout-dev', kind: 'checkout', branch: 'dev' },
  { id: 'merge-staging', kind: 'merge', branch: 'staging', confirm: true },
]

export const REFUSED_PROBLEMS = [
  'Step "push-dev": needs a checkout step before it.',
  'Step "merge-staging": a merge step needs "from".',
]

export const GROUP_PROJECTS = [
  { id: 'thefactory-tools', title: 'TheFactory Tools' },
  { id: 'thefactory-backend', title: 'TheFactory Backend' },
  { id: 'thefactory-ui', title: 'TheFactory UI' },
]

/** A group's page as its hook hands it, from fixed runs. */
export function groupDeployment(input: {
  runs?: DeploymentRun[]
  groupRuns?: DeploymentGroupRunRecord[]
  notStarted?: DeploymentNotStarted[]
  picks?: DeploymentStartPicks
  watched?: string[]
  restartPicks?: DeploymentRestartPicks
  signInAsk?: DeploymentSignInAsk
}): UseGroupDeployment {
  const runs = input.runs ?? []
  const groupRuns = input.groupRuns ?? []
  return {
    ...actions(),
    loaded: true,
    error: null,
    page: deploymentGroupPageView({
      projects: GROUP_PROJECTS,
      recipes: {
        'thefactory-tools': RELEASE_RECIPE,
        'thefactory-backend': NO_TESTS_RECIPE,
        'thefactory-ui': null,
      },
      runs,
      groupRuns,
      notStarted: input.notStarted ?? [],
      watched: input.watched ?? [],
      picks: input.picks ?? { unpicked: [], skips: { 'thefactory-tools': ['slack-tests'] } },
      ...(input.restartPicks ? { restartPicks: input.restartPicks } : {}),
      ...(input.signInAsk ? { signInAsk: input.signInAsk } : {}),
      now: DEPLOY_NOW,
    }),
    togglePick: noop,
    togglePickSkip: noop,
    modelChip: chipSlot,
    start: resolved,
    stopAsked: undefined,
    groupRunStacks: (groupRunId) => {
      const groupRun = groupRuns.find((g) => g.id === groupRunId)
      return groupRun
        ? deploymentGroupRunStacks({ groupRun, runs, projects: GROUP_PROJECTS, now: DEPLOY_NOW })
        : []
    },
  }
}

const inGroup = (
  run: DeploymentRun,
  projectId: string,
  title: string,
  groupRunId: string,
): DeploymentRun => ({
  ...run,
  id: `${projectId}-${groupRunId}`,
  projectId,
  title,
  groupRunId,
})

/** Two projects deploying together: one waits on the person, one at work. */
export const GROUP_LIVE_RUNS = [
  inGroup(WAITING_STAGING, 'thefactory-tools', 'TheFactory Tools', 'g-live'),
  inGroup(
    runningAt(FAKE_RELEASE_NO_TESTS_STEPS, 'ci-dev'),
    'thefactory-backend',
    'TheFactory Backend',
    'g-live',
  ),
]

export const GROUP_LIVE: DeploymentGroupRunRecord = {
  id: 'g-live',
  groupId: 'overseer',
  runIds: GROUP_LIVE_RUNS.map((r) => r.id),
  createdAt: FAKE_DEPLOY_AT,
}

/** The same start, where TheFactory UI could not start. */
export const GROUP_PARTLY: DeploymentGroupRunRecord = {
  ...GROUP_LIVE,
  notStarted: [{ projectId: 'thefactory-ui', reason: 'It has no deployment recipe yet.' }],
}

export const GROUP_PAST_RUNS = [
  inGroup(DONE, 'thefactory-tools', 'TheFactory Tools', 'g-past'),
  inGroup(
    fakeEndedRun({
      id: 'done-backend',
      projectId: 'thefactory-backend',
      title: 'TheFactory Backend',
      steps: FAKE_RELEASE_NO_TESTS_STEPS,
      createdAt: FAKE_DEPLOY_AT - 60 * 60_000,
    }),
    'thefactory-backend',
    'TheFactory Backend',
    'g-past',
  ),
]

export const GROUP_PAST: DeploymentGroupRunRecord = {
  id: 'g-past',
  groupId: 'overseer',
  runIds: GROUP_PAST_RUNS.map((r) => r.id),
  createdAt: DONE.createdAt,
}

/** A group deployment where TheFactory Tools was stopped while TheFactory Backend runs on. */
export const GROUP_STOPPED_RUNS = [
  inGroup(STOPPED, 'thefactory-tools', 'TheFactory Tools', 'g-stopped'),
  inGroup(
    runningAt(FAKE_RELEASE_NO_TESTS_STEPS, 'ci-dev'),
    'thefactory-backend',
    'TheFactory Backend',
    'g-stopped',
  ),
]

export const GROUP_STOPPED: DeploymentGroupRunRecord = {
  id: 'g-stopped',
  groupId: 'overseer',
  runIds: GROUP_STOPPED_RUNS.map((r) => r.id),
  createdAt: FAKE_DEPLOY_AT,
}

/** TheFactory Tools started again in the same group deployment, its stopped run kept as earlier. */
export const GROUP_RESTARTED_RUNS = [
  ...GROUP_STOPPED_RUNS,
  inGroup(
    runningAt(FAKE_RELEASE_STEPS, 'release', { createdAt: DEPLOY_NOW - 2 * 60_000 }),
    'thefactory-tools',
    'TheFactory Tools',
    'g-stopped-again',
  ),
].map((r) => (r.id === 'thefactory-tools-g-stopped-again' ? { ...r, groupRunId: 'g-stopped' } : r))

export const GROUP_RESTARTED: DeploymentGroupRunRecord = {
  ...GROUP_STOPPED,
  runIds: ['thefactory-tools-g-stopped-again', 'thefactory-backend-g-stopped'],
  earlierRunIds: ['thefactory-tools-g-stopped'],
}

/** A group start of the Amplify release asking for the one AWS sign-in. */
export const GROUP_START_ASK: DeploymentSignInAsk = {
  need: START_NEED,
  start: { kind: 'group', projects: [], agent: {} },
}

export { CARRY_ON_ASKED, FAILED_OPTIONAL, FAILED_REQUIRED, PAST, WAITING_CONFIRM }

/** A build still printing, longer than its block: the output followed to its last line. */
export const LONG_BUILD_OUTPUT = Array.from(
  { length: 60 },
  (_, index) => `> Task :app:compileModule${index + 1} \u001b[32mUP-TO-DATE\u001b[39m`,
)
  .concat('> Task :app:assembleRelease', 'Writing release bundle…')
  .join('\n')
