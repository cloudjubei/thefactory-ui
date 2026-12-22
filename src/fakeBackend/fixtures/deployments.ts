import type {
  DeploymentRecipe,
  DeploymentRun,
  DeploymentStep,
  DeploymentStepState,
} from 'thefactory-tools/types'

/** The moment every fake deployment is dated from. */
export const FAKE_DEPLOY_AT = Date.parse('2026-10-25T10:00:00.000Z')

const MIN = 60_000

/** A recipe like OSC's: tests (optional, fixed by an agent), release, three promotions. */
export const FAKE_RELEASE_STEPS: DeploymentStep[] = [
  { id: 'checkout-dev', kind: 'checkout', branch: 'dev' },
  {
    id: 'slack-tests',
    kind: 'command',
    label: 'Prepare Slack tests',
    command: 'npm run prepare_slack_tests',
    optional: true,
    fixWithAgent: true,
  },
  { id: 'release', kind: 'command', label: 'Prepare release', command: 'npm run release:prepare' },
  { id: 'commit', kind: 'commit', message: 'Release v{file:VERSION}' },
  { id: 'push-dev', kind: 'push', branch: 'dev', confirm: true },
  { id: 'ci-dev', kind: 'wait-ci', branch: 'dev' },
  { id: 'merge-staging', kind: 'merge', from: 'dev', branch: 'staging', confirm: true },
  { id: 'ci-staging', kind: 'wait-ci', branch: 'staging' },
  { id: 'merge-main', kind: 'merge', from: 'staging', branch: 'main', confirm: true },
  { id: 'ci-main', kind: 'wait-ci', branch: 'main' },
]

/** The Amplify app the fake's web deploys watch. */
export const FAKE_AMPLIFY_APP = 'd2x7kq9ampl1fy'

export const FAKE_AMPLIFY_URL = `https://eu-west-2.console.aws.amazon.com/amplify/apps/${FAKE_AMPLIFY_APP}/branches/main/deployments`

export const FAKE_SLACK_CHANNEL = '#deploys'

/** A release that ends with the Amplify deploy of main, announced in Slack. */
export const FAKE_AMPLIFY_RELEASE_STEPS: DeploymentStep[] = [
  ...FAKE_RELEASE_STEPS.filter((s) => s.id !== 'ci-main' && s.id !== 'slack-tests'),
  {
    id: 'deploy-main',
    kind: 'wait-deploy',
    service: 'amplify',
    app: FAKE_AMPLIFY_APP,
    region: 'eu-west-2',
    branch: 'main',
    slackChannel: FAKE_SLACK_CHANNEL,
  },
]

/** The Amplify job that deploys the fake's release. */
export const FAKE_AMPLIFY_JOB_ID = '214'

/** The deploy message the fake's Slack channel shows for its release. */
export const FAKE_SLACK_DEPLOY_LINE = 'Release v4.18.0 is live on app.example.com'

export const FAKE_SLACK_PERMALINK = 'https://example.slack.com/archives/C0DEPLOYS/p1761386400000100'

/** The same without its tests: like compass-web-admin's. */
export const FAKE_RELEASE_NO_TESTS_STEPS = FAKE_RELEASE_STEPS.filter((s) => s.id !== 'slack-tests')

/** One command in a folder of its own: like WarGames'. */
export const FAKE_ONE_COMMAND_STEPS: DeploymentStep[] = [
  {
    id: 'deploy',
    kind: 'command',
    label: 'Deploy',
    command: 'npm run deploy',
    folder: '/srv/hosting',
  },
]

/** The package a fake project publishes to npm, and the version its package.json holds. */
export const FAKE_NPM_PACKAGE = 'thefactory-ui'
export const FAKE_NPM_FROM = '0.4.2'

/** The files `npm pack --dry-run` lists for the fake package. */
export const FAKE_NPM_FILES = [
  { path: 'dist/index.js', size: 48_210 },
  { path: 'dist/index.d.ts', size: 6_140 },
  { path: 'dist/web/index.js', size: 131_904 },
  { path: 'package.json', size: 1_320 },
  { path: 'README.md', size: 2_048 },
]

/** The projects that use the fake package, and how they name it now. */
export const FAKE_NPM_DEPENDENTS = [
  { projectId: 'thefactory-overseer-web', from: '^0.4.2' },
  { projectId: 'overseer-local', from: '~0.4.0' },
]

/** A package's release: build it, publish it to npm, then move the projects that use it. */
export const FAKE_NPM_RELEASE_STEPS: DeploymentStep[] = [
  { id: 'checkout-main', kind: 'checkout', branch: 'main' },
  { id: 'build', kind: 'command', label: 'Build', command: 'npm run build' },
  { id: 'publish', kind: 'publish-npm' },
  { id: 'bump', kind: 'bump-dependents', branch: 'dev' },
]

export const fakeRecipe = (steps: DeploymentStep[]): DeploymentRecipe => ({
  version: 1,
  steps,
  updatedAt: FAKE_DEPLOY_AT - 7 * 24 * 60 * MIN,
})

/** What each step prints, as the fake's logs. */
export const FAKE_STEP_OUTPUT: Record<string, string> = {
  'checkout-dev': 'Fetching origin\nHEAD is now at 9c1e2a4 fix(auth): refresh token race\n',
  'slack-tests':
    '> prepare_slack_tests\nSeeding Slack workspace fixtures (12 channels)\nTests: 4 failing\nFAIL src/slack/digest.spec.ts › sends the weekly digest\n',
  release:
    '> release:prepare\nRunning tests… 412 passed\nBumping version 4.17.2 → 4.18.0\nWriting CHANGELOG.md (14 entries)\n',
  commit: '[dev f03b7d1] Release v4.18.0\n 2 files changed\n',
  'push-dev': 'To github.com:example/app.git\n   9c1e2a4..f03b7d1  dev -> dev\n',
  'ci-dev': 'lint            ✓ 48s\nunit tests      ✓ 3m 10s\nbuild           ✓ 1m 02s\n',
  'merge-staging': 'Merge made by the ort strategy.\n   41aa0c2..7be3e19  staging -> staging\n',
  'ci-staging': 'lint            ✓ 51s\nunit tests      ✓ 3m 02s\ne2e             ✓ 4m 40s\n',
  'merge-main': 'Merge made by the ort strategy.\n   7be3e19..c2d4e61  main -> main\n',
  'ci-main': 'lint            ✓ 49s\nunit tests      ✓ 3m 05s\n',
  'deploy-main': '',
  deploy: '> deploy\nBuilding bundle… done\nUploading 214 files\n',
}

/** The commit each promotion waits on in the fake. */
/** The version and build every fake version ask finds in its targets' files. */
export const FAKE_VERSION_NOW = '5.16.13'
export const FAKE_BUILD_NOW = 115

export const FAKE_DEPLOY_SHA = 'f03b7d1c2e4a5b6c7d8e9f00112233445566778'

export const FAKE_PENDING_COMMITS = [
  { sha: FAKE_DEPLOY_SHA, subject: 'Release v4.18.0' },
  {
    sha: '8a1c0de4b5f6a7980112233445566778899aabbc',
    subject: 'fix(notifications): await queue flush',
  },
  { sha: '77b0c0ffee11223344556677889900aabbccddee', subject: 'feat(digest): weekly Slack digest' },
]

/** What a fake step's attempt looks like once it ended. */
export function fakeAttempt(stepId: string, startedAt: number, error?: string) {
  const text = FAKE_STEP_OUTPUT[stepId] ?? ''
  return {
    startedAt,
    endedAt: startedAt + 65_000,
    logBytes: text.length,
    ...(error ? { error } : {}),
  }
}

/** Why a deploy step failed when it could not read the deploy without an AWS sign-in. */
export const FAKE_AWS_SIGN_IN_ERROR = 'Sign in to AWS to check this deploy, then retry.'

/**
 * A finished run of `steps`: every step passed but `skipped`; `endAt` stops it
 * there with `ending`, its attempt asking for the `needsSignIn` provider's sign-in.
 */
export function fakeEndedRun(input: {
  id: string
  projectId: string
  title: string
  steps: DeploymentStep[]
  createdAt: number
  skipped?: string[]
  endAt?: number
  ending?: 'failed' | 'stopped'
  error?: string
  needsSignIn?: string
  groupRunId?: string
}): DeploymentRun {
  const skipped = new Set(input.skipped ?? [])
  const end = input.endAt ?? input.steps.length
  const steps: Record<string, DeploymentStepState> = {}
  input.steps.forEach((step, index) => {
    const at = input.createdAt + index * 2 * MIN
    if (skipped.has(step.id)) steps[step.id] = { status: 'skipped', attempts: [] }
    else if (index < end)
      steps[step.id] = { status: 'passed', attempts: [fakeAttempt(step.id, at)] }
    else if (index === end && input.ending === 'failed') {
      const attempt = fakeAttempt(step.id, at, input.error)
      const needs = input.needsSignIn ? { needsSignIn: input.needsSignIn } : {}
      steps[step.id] = { status: 'failed', attempts: [{ ...attempt, ...needs }] }
    } else steps[step.id] = { status: 'pending', attempts: [] }
  })
  return {
    id: input.id,
    projectId: input.projectId,
    ...(input.groupRunId ? { groupRunId: input.groupRunId } : {}),
    title: input.title,
    recipe: fakeRecipe(input.steps),
    skippedStepIds: [...skipped],
    status: input.ending ?? 'succeeded',
    cursor: end,
    steps,
    decisions: [{ action: 'start', decidedBy: 'person', decidedVia: 'web', at: input.createdAt }],
    createdAt: input.createdAt,
    updatedAt: input.createdAt + (end + 1) * 2 * MIN,
  }
}
