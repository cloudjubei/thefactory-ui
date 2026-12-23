import { describe, expect, it } from 'vitest'
import type { DeploymentRun, DeploymentStep, DeploymentStepAttempt } from 'thefactory-tools/types'
import {
  addDeploymentNeed,
  removeDeploymentNeed,
  setDeploymentNeed,
  canRestartDeploymentRun,
  deploymentFixerText,
  deploymentProviderName,
  deploymentRefusalSignIn,
  deploymentRestartSkips,
  deploymentRestartView,
  deploymentRunSignInView,
  deploymentSignInAskKey,
  deploymentSignInMet,
  deploymentSignInNews,
  deploymentSignInRegion,
  deploymentStartSignInView,
  addDeploymentStep,
  appendDeploymentOutput,
  applyDeploymentAction,
  changeDeploymentStepKind,
  deploymentAgentFields,
  deploymentConfirmView,
  deploymentDraftProblems,
  deploymentFailureView,
  deploymentGroupPastRows,
  deploymentLogKey,
  deploymentNeedsYouCount,
  deploymentPastRows,
  deploymentProblemsByStep,
  deploymentRecipeView,
  deploymentRunView,
  deploymentStages,
  deploymentStepBody,
  deploymentStepIsLive,
  deploymentStepEditorViews,
  deploymentOutputFiles,
  deploymentVersionAskView,
  deploymentVersionAnswer,
  deploymentRevealKey,
  deploymentStepLines,
  deploymentStepRows,
  deploymentStepState,
  deploymentValidSkips,
  deploymentWhen,
  foldDeploymentSteps,
  isDeploymentNeedsYou,
  isStartingDeploymentRun,
  moveDeploymentStep,
  removeDeploymentStep,
  setDeploymentStepField,
  setDeploymentStepFlag,
  shortSha,
  sortDeploymentRuns,
  splitDeploymentProblems,
  startingDeploymentRun,
  toggleDeploymentSkip,
  upsertDeploymentRun,
  utf8ByteLength,
} from './deployment'
import type { DeploymentReleasePick, DeploymentStepState } from './deploymentTypes'
import { pickLaunchApi, pickLaunchCli } from './launchAgentPick'
import { NO_LAUNCH_AGENT_PICK } from './launchAgentPickConstants'
import {
  NPM_RECIPE,
  NPM_STEPS,
  ONE_STEP_RECIPE,
  OSC_RECIPE,
  OSC_STEPS,
  T0,
  runAt,
} from './testUtils/deploymentFakes'

const SHA = 'f03b7d1c2e4a5b6c7d8e9f00112233445566778899'
const MIN = 60_000

const awaiting = (stepIndex = 4): DeploymentRun =>
  runAt(stepIndex, 'waiting', {
    status: 'awaiting-confirmation',
    pendingConfirmation: {
      stepId: OSC_STEPS[stepIndex]!.id,
      what: 'Pushes dev to GitHub with 2 new commits.',
      branch: OSC_STEPS[stepIndex]!.branch!,
      sha: SHA,
      commits: [
        { sha: SHA, subject: 'Release v4.18.0' },
        { sha: 'b'.repeat(40), subject: 'fix(auth): refresh token race' },
      ],
    },
  })

const failedAt = (index: number, over: Partial<DeploymentRun> = {}): DeploymentRun =>
  runAt(index, 'failed', { status: 'failed', ...over })

describe('deploymentAgentFields', () => {
  it('names the CLI model as the start body does, and sends nothing for no pick', () => {
    expect(deploymentAgentFields(NO_LAUNCH_AGENT_PICK)).toEqual({})
    expect(deploymentAgentFields(pickLaunchCli('claude', 'cred-1', 'opus', 'high'))).toEqual({
      runner: 'cli',
      cliTool: 'claude',
      model: 'opus',
      cliCredentialId: 'cred-1',
      effort: 'high',
    })
    expect(deploymentAgentFields(pickLaunchApi('low'))).toEqual({ runner: 'api', effort: 'low' })
  })
})

describe('deploymentWhen and shortSha', () => {
  it('says minutes, then hours, then yesterday and days', () => {
    expect(deploymentWhen(T0 + 5 * MIN, T0)).toBe('5 minutes ago')
    expect(deploymentWhen(T0 + 25 * 60 * MIN, T0)).toBe('yesterday')
    expect(deploymentWhen(T0 + 3 * 24 * 60 * MIN, T0)).toBe('3 days ago')
    expect(deploymentWhen(T0, T0 + MIN)).toBe('just now')
  })

  it('keeps seven characters of a commit', () => {
    expect(shortSha(SHA)).toBe('f03b7d1')
  })
})

describe('deploymentStepState', () => {
  const at = (run: DeploymentRun, i: number) => deploymentStepState(run, run.recipe.steps[i]!)

  it('reads each stored status as the step words', () => {
    const run = runAt(2, 'running')
    expect([at(run, 0), at(run, 2), at(run, 3)]).toEqual(['done', 'running', 'queued'])
    expect(at(awaiting(), 4)).toBe('needs')
    expect(at(runAt(5, 'waiting'), 5)).toBe('checks')
    expect(at(failedAt(1), 1)).toBe('failed')
  })

  it('tells a step stopped by a person from one that failed', () => {
    const run = runAt(2, 'failed', { status: 'stopped' })
    run.steps.release!.attempts[0]!.error = 'Stopped by a person.'
    expect(at(run, 2)).toBe('stopped')
    const pendingStop = runAt(3, 'pending', { status: 'stopped' })
    expect(at(pendingStop, 3)).toBe('stopped')
    expect(at(pendingStop, 4)).toBe('queued')
  })

  it('tells a step carried on past from one turned off', () => {
    const run = runAt(2, 'running')
    run.steps['slack-tests'] = { status: 'skipped', attempts: [] }
    expect(at(run, 1)).toBe('skipped')
    run.decisions.push({
      action: 'skip',
      stepId: 'slack-tests',
      decidedBy: 'person',
      decidedVia: 'web',
      at: T0,
    })
    expect(at(run, 1)).toBe('carried')
  })
})

describe('deploymentStages', () => {
  it('starts a stage at the checkout and at each merge', () => {
    expect(deploymentStages(OSC_STEPS).map((s) => s?.label)).toEqual([
      'On dev',
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      'Into staging',
      undefined,
    ])
  })

  it('draws no divider when every step works in one place', () => {
    expect(deploymentStages(ONE_STEP_RECIPE.steps)).toEqual([undefined])
    expect(deploymentStages(OSC_STEPS.slice(0, 3))).toEqual([undefined, undefined, undefined])
  })
})

describe('deploymentStepRows', () => {
  it('shows the recipe with tags, details and the skips picked', () => {
    const rows = deploymentStepRows(OSC_STEPS, { skips: ['slack-tests'], now: T0 })
    expect(rows[1]).toMatchObject({
      number: 2,
      title: 'Prepare Slack tests',
      detail: 'npm run prepare_slack_tests',
      tags: ['Optional', 'Agent'],
      state: 'skipped',
      stateLabel: 'Skipped',
      optional: true,
      current: false,
    })
    expect(rows[2]).toMatchObject({ title: 'npm run release:prepare', state: 'queued' })
    expect(rows[2]!.detail).toBeUndefined()
    expect(rows[4]!.tags).toEqual(['You confirm'])
    expect(rows[5]!.tags).toEqual(['Checks'])
    expect(rows[0]!.stage).toEqual({ label: 'On dev' })
  })

  it('tags the npm steps as confirmed by the person, and shows what a publish put out', () => {
    expect(deploymentStepRows(NPM_STEPS, { now: T0 }).map((r) => r.tags)).toEqual([
      [],
      [],
      ['You confirm'],
      ['You confirm'],
    ])
    const run = runAt(3, 'pending', {}, NPM_RECIPE)
    run.steps.publish!.attempts[0]!.publish = { package: 'pkg', version: '1.0.0', files: [] }
    run.release = {
      package: 'pkg',
      version: '1.0.0',
      url: 'https://www.npmjs.com/package/pkg/v/1.0.0',
      tag: 'pkg@1.0.0',
      branch: 'main',
    }
    const rows = deploymentStepRows(NPM_STEPS, { run, now: T0 })
    expect(rows[2]!.release).toMatchObject({ title: 'pkg@1.0.0', tag: 'latest' })
    expect(rows[1]).not.toHaveProperty('release')
    expect(deploymentStepRows(NPM_STEPS, { now: T0 })[2]).not.toHaveProperty('release')
  })

  it('names the folder a label-less command runs in', () => {
    expect(deploymentStepRows(ONE_STEP_RECIPE.steps, { now: T0 })[0]!.detail).toBe(
      'in /srv/hosting',
    )
  })

  it('in a run, shows the time a step took or has taken and which one is current', () => {
    const run = runAt(2, 'running')
    const rows = deploymentStepRows(run.recipe.steps, { run, now: T0 + 2 * MIN })
    expect(rows[0]).toMatchObject({ state: 'done', duration: '1m 5s', hasOutput: true, attempt: 1 })
    expect(rows[2]).toMatchObject({ state: 'running', duration: '2m', current: true })
    expect(rows[3]).toMatchObject({ state: 'queued', current: false, hasOutput: false, attempt: 0 })
    expect(rows[3]!.duration).toBeUndefined()
  })

  it('shows a deploy step as Deploying on Amplify, with its job and Slack message as lines', () => {
    const recipe = {
      ...OSC_RECIPE,
      steps: [
        ...OSC_STEPS.slice(0, 5),
        {
          id: 'deploy-dev',
          kind: 'wait-deploy' as const,
          service: 'amplify' as const,
          app: 'd1abc',
          region: 'eu-west-2',
          branch: 'dev',
          slackChannel: '#deploys',
        },
      ],
    }
    const run = runAt(5, 'waiting', {}, recipe)
    run.steps['deploy-dev']!.attempts[0]!.deploy = {
      state: 'pending',
      url: 'https://amplify/deploys',
      jobId: '12',
      status: 'RUNNING',
    }
    const rows = deploymentStepRows(recipe.steps, { run, now: T0 + MIN })
    expect(rows[5]).toMatchObject({
      title: 'Deploy dev on Amplify',
      detail: 'd1abc · eu-west-2',
      tags: ['Amplify', 'Slack'],
      state: 'checks',
      stateLabel: 'Deploying',
      lines: [
        {
          kind: 'deploy',
          text: 'Amplify job 12 · Running',
          url: 'https://amplify/deploys',
          quiet: false,
        },
      ],
    })
    expect(rows[0]!.lines).toEqual([])
    const ci = deploymentStepRows(OSC_STEPS, { run: runAt(5, 'waiting'), now: T0 })[5]!
    expect(ci.stateLabel).toBe('Waiting for checks')
    expect(
      deploymentStepRows(
        [{ id: 'd', kind: 'wait-deploy', service: 'amplify', app: 'd1', branch: 'dev' }],
        { now: T0 },
      )[0]!.detail,
    ).toBe('d1')
  })

  it('marks no step current once a run ended', () => {
    const run = runAt(2, 'passed', { status: 'succeeded' })
    expect(deploymentStepRows(run.recipe.steps, { run, now: T0 }).some((r) => r.current)).toBe(
      false,
    )
  })
})

describe('the files a build step built', () => {
  const APK = {
    path: 'app/build/outputs/apk/covisionTest/release/app-covisionTest-release.apk',
    absolutePath:
      '/rt/deployments/covision-android/repo/app/build/outputs/apk/covisionTest/release/app-covisionTest-release.apk',
    sizeBytes: 146_800_640,
    modifiedAt: T0,
  }
  const IPA = { ...APK, path: 'build/Covision.ipa', sizeBytes: 52_000_000 }

  it('names each file, its size in words, and keeps its path to show it by', () => {
    expect(deploymentOutputFiles({ startedAt: T0, logBytes: 0, outputs: [APK, IPA] })).toEqual([
      { path: APK.path, name: 'app-covisionTest-release.apk', size: '140 MB' },
      { path: 'build/Covision.ipa', name: 'Covision.ipa', size: '49.6 MB' },
    ])
    expect(deploymentOutputFiles({ startedAt: T0, logBytes: 0 })).toEqual([])
    expect(deploymentOutputFiles(undefined)).toEqual([])
  })

  it('shows them under a done step only, from its last attempt', () => {
    const run = runAt(3, 'running')
    run.steps.release!.attempts[0]!.outputs = [APK]
    const rows = deploymentStepRows(run.recipe.steps, { run, now: T0 + MIN })
    expect(rows[2]!.outputs.map((f) => f.name)).toEqual(['app-covisionTest-release.apk'])
    expect(rows[1]!.outputs).toEqual([])
    const failed = runAt(2, 'failed', { status: 'failed' })
    failed.steps.release!.attempts[0]!.outputs = [APK]
    expect(deploymentStepRows(failed.recipe.steps, { run: failed, now: T0 })[2]!.outputs).toEqual(
      [],
    )
    expect(deploymentStepRows(OSC_STEPS, { now: T0 })[2]!.outputs).toEqual([])
  })

  it('keys a file’s Finder state by its run, step and path', () => {
    expect(deploymentRevealKey('run-1', 'test-apk', 'out/a.apk')).toBe('run-1:test-apk:out/a.apk')
  })
})

describe('the version ask', () => {
  const BUMP_STEPS = [
    { id: 'checkout', kind: 'checkout' as const, branch: 'dev' },
    {
      id: 'bump',
      kind: 'bump-version' as const,
      branch: 'dev',
      optional: true as const,
      targets: [
        {
          label: 'App',
          file: 'app/build.gradle',
          versionKey: 'versionName',
          buildKey: 'versionCode',
          format: 'gradle' as const,
        },
      ],
    },
    { id: 'build', kind: 'command' as const, command: './gradlew assembleRelease' },
  ]
  const asking = (
    targets = [{ label: 'App', version: '5.16.13', build: 115, next: '5.16.14', nextBuild: 116 }],
  ) =>
    runAt(
      1,
      'waiting',
      {
        status: 'awaiting-confirmation',
        pendingVersion: { stepId: 'bump', branch: 'dev', targets, askedAt: T0 },
      },
      { version: 1, steps: BUMP_STEPS, updatedAt: T0 },
    )

  it('asks which version this build is, the next patch offered and the build going up by one', () => {
    const run = asking()
    expect(deploymentVersionAskView(run)).toEqual({
      stepId: 'bump',
      question: 'Which version is this build?',
      targets: [{ label: 'App', current: '5.16.13', proposed: '5.16.14', build: '115 → 116' }],
      stop: 'Stop the deployment',
    })
    const view = deploymentRunView(run, T0)
    expect(view.versionAsk?.stepId).toBe('bump')
    expect(deploymentStepBody(view, view.steps[1]!)).toBe('version')
    expect(view.steps[1]).toMatchObject({ state: 'needs', tags: ['Optional', 'You confirm'] })
    expect(deploymentVersionAskView(runAt(1, 'running'))).toBeUndefined()
  })

  it('names its buttons by the versions typed, and holds the bump while one is not valid', () => {
    const view = deploymentVersionAskView(asking())!
    expect(deploymentVersionAnswer(view, { App: '5.16.14' })).toEqual({
      bump: 'Bump to 5.16.14 and build',
      keep: 'Build 5.16.13 again',
      problems: {},
      versions: [{ label: 'App', version: '5.16.14' }],
    })
    expect(deploymentVersionAnswer(view, {})).toMatchObject({
      bump: 'Bump to 5.16.14 and build',
      versions: [{ label: 'App', version: '5.16.14' }],
    })
    expect(deploymentVersionAnswer(view, { App: '5.16.13' })).toEqual({
      bump: 'Bump to 5.16.13 and build',
      keep: 'Build 5.16.13 again',
      problems: { App: 'The version must be greater than 5.16.13.' },
    })
    expect(deploymentVersionAnswer(view, { App: '5.16' })).toMatchObject({
      problems: { App: 'The version must be greater than 5.16.13.' },
    })
    expect(deploymentVersionAnswer(view, { App: 'next' })).toMatchObject({
      problems: { App: 'A version is numbers with dots, such as 5.16.14.' },
    })
  })

  it('words its buttons for several targets at once', () => {
    const view = deploymentVersionAskView(
      asking([
        { label: 'Events', version: '3.0.8', build: 125, next: '3.0.9', nextBuild: 126 },
        { label: 'Onsite', version: '5.16.6', build: 101, next: '5.16.7', nextBuild: 102 },
      ]),
    )!
    expect(deploymentVersionAnswer(view, {})).toMatchObject({
      bump: 'Bump to 3.0.9 and 5.16.7 and build',
      keep: 'Build 3.0.8 and 5.16.6 again',
    })
  })

  it('answers at once: a bump goes on with the step, building the current version passes it', () => {
    const run = asking()
    const bumped = applyDeploymentAction(
      run,
      { kind: 'answer-version', runId: run.id, stepId: 'bump', bump: true },
      T0,
    )
    expect(bumped.status).toBe('running')
    expect(bumped.pendingVersion).toBeUndefined()
    expect(bumped.steps.bump!.status).toBe('running')
    const kept = applyDeploymentAction(
      run,
      { kind: 'answer-version', runId: run.id, stepId: 'bump', bump: false },
      T0,
    )
    expect(kept.steps.bump!.status).toBe('passed')
    expect(kept.cursor).toBe(2)
    expect(
      applyDeploymentAction(
        run,
        { kind: 'answer-version', runId: run.id, stepId: 'build', bump: true },
        T0,
      ),
    ).toBe(run)
  })
})

describe('deploymentConfirmView', () => {
  it('asks to push the branch, with the exact commit and what it carries', () => {
    expect(deploymentConfirmView(awaiting())).toEqual({
      stepId: 'push-dev',
      question: 'Push dev to GitHub?',
      what: 'Pushes dev to GitHub with 2 new commits.',
      branch: 'dev',
      sha: SHA,
      shortSha: 'f03b7d1',
      commits: [
        { sha: SHA, shortSha: 'f03b7d1', subject: 'Release v4.18.0' },
        { sha: 'b'.repeat(40), shortSha: 'bbbbbbb', subject: 'fix(auth): refresh token race' },
      ],
      button: 'Push dev',
    })
  })

  it('asks to publish the exact version with its tag and files, in place of the push words', () => {
    const run = runAt(
      2,
      'waiting',
      {
        status: 'awaiting-confirmation',
        pendingConfirmation: {
          stepId: 'publish',
          what: 'Publish pkg@2.0.0 to npm',
          branch: 'main',
          sha: SHA,
          commits: [],
          publish: {
            package: 'pkg',
            from: '1.0.0',
            version: '2.0.0',
            files: [{ path: 'a.js', size: 2048 }],
          },
        },
      },
      NPM_RECIPE,
    )
    expect(deploymentConfirmView(run)).toMatchObject({
      question: 'Publish pkg@2.0.0 to npm?',
      button: 'Publish 2.0.0',
      shortSha: 'f03b7d1',
      publish: {
        tag: 'latest',
        files: [{ path: 'a.js', size: '2 KB' }],
        filesSummary: '1 file · 2 KB',
      },
    })
    expect(deploymentConfirmView(run)).not.toHaveProperty('bumps')
  })

  it('asks to bump the projects that use it, by their titles', () => {
    const run = runAt(
      3,
      'waiting',
      {
        status: 'awaiting-confirmation',
        pendingConfirmation: {
          stepId: 'bump',
          what: 'Move 1 project to pkg ^2.0.0 on dev',
          branch: 'dev',
          sha: SHA,
          commits: [{ sha: SHA, subject: 'ui: ^1.0.0 → ^2.0.0' }],
          bumps: [{ projectId: 'ui', state: 'changed', from: '^1.0.0', to: '^2.0.0', sha: SHA }],
        },
      },
      NPM_RECIPE,
    )
    expect(deploymentConfirmView(run, { ui: 'Factory UI' })).toMatchObject({
      question: 'Move 1 project to ^2.0.0?',
      button: 'Bump 1 project',
      bumps: [{ projectId: 'ui', title: 'Factory UI', from: '^1.0.0', to: '^2.0.0' }],
    })
    expect(deploymentRunView(run, T0, { ui: 'Factory UI' }).confirm?.bumps?.[0]?.title).toBe(
      'Factory UI',
    )
  })

  it('asks to merge for a merge step', () => {
    expect(deploymentConfirmView(awaiting(6))).toMatchObject({
      question: 'Merge dev into staging?',
      button: 'Merge and push',
    })
  })

  it('is absent unless the run waits for a confirmation', () => {
    expect(deploymentConfirmView(runAt(2, 'running'))).toBeUndefined()
    const { pendingConfirmation: _gone, ...noPending } = awaiting()
    expect(deploymentConfirmView(noPending)).toBeUndefined()
  })
})

describe('deploymentFailureView', () => {
  it('offers Carry on only on a failed optional step, naming what runs next', () => {
    expect(deploymentFailureView(failedAt(1))).toEqual({
      stepId: 'slack-tests',
      reason: 'Tests: 4 failing',
      environment: false,
      canCarryOn: true,
      hint: 'Retry runs it again. Carry on goes to npm run release:prepare with this step failed.',
    })
    expect(deploymentFailureView(failedAt(2))).toEqual({
      stepId: 'release',
      reason: 'Tests: 4 failing',
      environment: false,
      canCarryOn: false,
      hint: 'Retry runs it again.',
    })
  })

  it('shows the ask once the backend asked to carry on', () => {
    const run = failedAt(1, {
      pendingSkip: {
        stepId: 'slack-tests',
        error: 'Tests: 4 failing',
        next: 'npm run release:prepare',
        askedAt: T0,
      },
    })
    expect(deploymentFailureView(run)!.ask).toEqual({
      question: 'Carry on anyway?',
      error: 'Tests: 4 failing',
      next: 'npm run release:prepare runs next.',
    })
    const last = failedAt(1, { pendingSkip: { stepId: 'slack-tests', error: 'x', askedAt: T0 } })
    expect(deploymentFailureView(last)!.ask!.next).toBe(
      'Nothing runs after it: the deployment ends.',
    )
  })

  it('shows no ask for a required step or another step', () => {
    const asked = { stepId: 'release', error: 'x', askedAt: T0 }
    expect(deploymentFailureView(failedAt(2, { pendingSkip: asked }))!.ask).toBeUndefined()
    const other = { stepId: 'other', error: 'x', askedAt: T0 }
    expect(deploymentFailureView(failedAt(1, { pendingSkip: other }))!.ask).toBeUndefined()
  })

  it('asks for the sign-in the step waits on, with the step’s region where it has one', () => {
    const run = failedAt(2)
    const attempt = run.steps.release!.attempts.at(-1)!
    attempt.error = 'Sign in to AWS to check this deploy, then retry.'
    attempt.needsSignIn = 'aws'
    expect(deploymentFailureView(run)).toMatchObject({
      reason: 'Sign in to AWS to check this deploy, then retry.',
      signIn: { provider: 'aws' },
    })
    run.recipe = {
      ...run.recipe,
      steps: run.recipe.steps.map((s, i) => (i === 2 ? { ...s, region: 'eu-west-2' } : s)),
    }
    expect(deploymentFailureView(run)!.signIn).toEqual({ provider: 'aws', region: 'eu-west-2' })
  })

  it('asks for no sign-in when only an earlier attempt needed one', () => {
    const run = failedAt(2)
    const attempts = run.steps.release!.attempts
    attempts.unshift({ ...attempts[0]!, needsSignIn: 'aws' })
    expect(deploymentFailureView(run)!.signIn).toBeUndefined()
  })

  it('falls back when the attempt has no error, and is absent off a failure', () => {
    const run = failedAt(1)
    run.steps['slack-tests']!.attempts = []
    expect(deploymentFailureView(run)!.reason).toBe('The step failed.')
    expect(deploymentFailureView(runAt(1, 'running'))).toBeUndefined()
    expect(deploymentFailureView(failedAt(99))).toBeUndefined()
  })
})

describe('deploymentRunView', () => {
  it('shows a run going on: status, progress, time and that it can stop', () => {
    const view = deploymentRunView(runAt(2, 'running'), T0 + 3 * MIN)
    expect(view).toMatchObject({
      id: 'run-1',
      statusLabel: 'Running',
      tone: 'running',
      started: '3 minutes ago',
      duration: '3m',
      doneCount: 2,
      total: 8,
      progress: 'npm run release:prepare',
      active: true,
      needsYou: false,
      canStop: true,
      currentStepId: 'release',
    })
    expect(view.confirm).toBeUndefined()
    expect(view.failure).toBeUndefined()
  })

  it('shows a run waiting on the person with its confirmation', () => {
    const view = deploymentRunView(awaiting(), T0)
    expect(view).toMatchObject({ statusLabel: 'Needs you', tone: 'on_hold', needsYou: true })
    expect(view.confirm?.stepId).toBe('push-dev')
  })

  it('lets a failed run be stopped and decided on', () => {
    const view = deploymentRunView(failedAt(1), T0)
    expect(view).toMatchObject({
      statusLabel: 'Failed',
      active: false,
      needsYou: true,
      canStop: true,
    })
    expect(view.failure?.stepId).toBe('slack-tests')
  })

  it('ends a finished run at all steps done, timed to its last change', () => {
    const run = runAt(8, 'pending', { status: 'succeeded', updatedAt: T0 + 41 * MIN })
    const view = deploymentRunView(run, T0 + 90 * MIN)
    expect(view).toMatchObject({
      statusLabel: 'Done',
      progress: 'All steps done',
      duration: '41m',
      canStop: false,
    })
    expect(view.currentStepId).toBeUndefined()
  })

  it('says where a stopped run stopped', () => {
    const view = deploymentRunView(runAt(4, 'pending', { status: 'stopped' }), T0)
    expect(view).toMatchObject({
      statusLabel: 'Cancelled',
      stoppedAt: 'Stopped at Push dev',
      canStop: false,
    })
  })

  it('says nothing of progress at an end with no step', () => {
    expect(deploymentRunView(runAt(8, 'pending', { status: 'failed' }), T0).progress).toBe('')
    expect(
      deploymentRunView(runAt(8, 'pending', { status: 'stopped' }), T0).stoppedAt,
    ).toBeUndefined()
  })

  it('leaves the time out when there is none', () => {
    expect(deploymentRunView(runAt(0, 'pending', { createdAt: T0 }), T0).duration).toBeUndefined()
  })
})

describe('foldDeploymentSteps', () => {
  const rows = deploymentStepRows(OSC_STEPS, { now: T0 })

  it('keeps the step before, the current one and the next', () => {
    const folded = foldDeploymentSteps(rows, 'commit', false)
    expect(folded.rows.map((r) => r.id)).toEqual(['release', 'commit', 'push-dev'])
    expect([folded.earlier, folded.later]).toEqual([2, 3])
  })

  it('folds nothing at the ends past the list', () => {
    expect(foldDeploymentSteps(rows, 'checkout-dev', false)).toMatchObject({ earlier: 0, later: 6 })
    expect(foldDeploymentSteps(rows, 'ci-staging', false)).toMatchObject({ earlier: 6, later: 0 })
  })

  it('shows every step unfolded or with none current', () => {
    expect(foldDeploymentSteps(rows, 'commit', true).rows).toHaveLength(8)
    expect(foldDeploymentSteps(rows, undefined, false)).toMatchObject({ earlier: 0, later: 0 })
  })
})

describe('deploymentRecipeView', () => {
  it('counts the steps that run and labels Start with them', () => {
    expect(
      deploymentRecipeView(OSC_RECIPE, ['slack-tests'], { active: false, now: T0 }),
    ).toMatchObject({
      stepCount: 8,
      runCount: 7,
      startLabel: 'Start · 7 steps',
      canStart: true,
    })
    expect(deploymentRecipeView(ONE_STEP_RECIPE, [], { active: false, now: T0 }).startLabel).toBe(
      'Start · 1 step',
    )
  })

  it('keeps Start off while one runs or with no recipe', () => {
    expect(deploymentRecipeView(OSC_RECIPE, [], { active: true, now: T0 })).toMatchObject({
      canStart: false,
      blocked: 'One deployment at a time',
    })
    expect(deploymentRecipeView(null, [], { active: false, now: T0 })).toMatchObject({
      canStart: false,
      blocked: 'Add a recipe first',
      stepCount: 0,
    })
  })

  it('offers the version and dry run on a recipe that publishes, and keeps Start off on a bad one', () => {
    const release = (over: Partial<DeploymentReleasePick>) => ({
      pick: { bump: 'minor' as const, exact: '', dryRun: false, ...over },
      from: '0.1.0',
    })
    const view = deploymentRecipeView(NPM_RECIPE, [], {
      active: false,
      now: T0,
      release: release({}),
    })
    expect(view).toMatchObject({
      startLabel: 'Start · 4 steps',
      canStart: true,
      release: { stepId: 'publish', bump: 'minor', from: '0.1.0', to: '0.2.0' },
    })
    expect(
      deploymentRecipeView(NPM_RECIPE, [], {
        active: false,
        now: T0,
        release: release({ dryRun: true }),
      }),
    ).toMatchObject({ startLabel: 'Dry run · 4 steps', canStart: true })
    expect(
      deploymentRecipeView(NPM_RECIPE, [], {
        active: false,
        now: T0,
        release: release({ bump: 'exact', exact: 'next' }),
      }).canStart,
    ).toBe(false)
    expect(
      deploymentRecipeView(OSC_RECIPE, [], { active: false, now: T0, release: release({}) }),
    ).not.toHaveProperty('release')
  })

  it('keeps Start off when every step is off', () => {
    const recipe = {
      ...ONE_STEP_RECIPE,
      steps: [{ ...ONE_STEP_RECIPE.steps[0]!, optional: true as const }],
    }
    expect(deploymentRecipeView(recipe, ['deploy'], { active: false, now: T0 }).canStart).toBe(
      false,
    )
  })
})

describe('the skips', () => {
  it('keeps only optional steps the recipe still has', () => {
    expect(deploymentValidSkips(OSC_RECIPE, ['slack-tests', 'release', 'gone'])).toEqual([
      'slack-tests',
    ])
    expect(deploymentValidSkips(undefined, ['slack-tests'])).toEqual([])
  })

  it('turns a step off and on again', () => {
    expect(toggleDeploymentSkip([], 'a')).toEqual(['a'])
    expect(toggleDeploymentSkip(['a', 'b'], 'a')).toEqual(['b'])
  })
})

describe('deploymentPastRows', () => {
  it('lists runs newest first with what happened', () => {
    const done = runAt(8, 'pending', {
      id: 'done',
      status: 'succeeded',
      createdAt: T0 - 60 * MIN,
      updatedAt: T0 - 20 * MIN,
    })
    done.steps['slack-tests'] = { status: 'skipped', attempts: [] }
    const failed = failedAt(5, { id: 'failed', createdAt: T0 - 30 * MIN, updatedAt: T0 - 10 * MIN })
    const stopped = runAt(4, 'pending', {
      id: 'stopped',
      status: 'stopped',
      createdAt: T0 - 90 * MIN,
      updatedAt: T0 - 80 * MIN,
    })
    const going = runAt(2, 'running', { id: 'going', createdAt: T0 - 5 * MIN })
    const rows = deploymentPastRows([done, stopped, failed, going], T0)
    expect(rows.map((r) => [r.id, r.summary, r.statusLabel, r.duration])).toEqual([
      ['going', 'npm run release:prepare', 'Running', '5m'],
      ['failed', 'Failed at Wait for CI on dev', 'Failed', '20m'],
      ['done', '8 steps · Prepare Slack tests skipped', 'Done', '40m'],
      ['stopped', 'Stopped at Push dev', 'Cancelled', '10m'],
    ])
    expect(rows[0]!.when).toBe('5 minutes ago')
  })

  it('says a step count alone when nothing was skipped, and nothing for an end with no step', () => {
    const one = runAt(1, 'pending', { status: 'succeeded' }, ONE_STEP_RECIPE)
    expect(deploymentPastRows([one], T0)[0]!.summary).toBe('1 step')
    const ended = runAt(8, 'pending', { status: 'failed', createdAt: T0, updatedAt: T0 })
    expect(deploymentPastRows([ended], T0)[0]).toMatchObject({ summary: '' })
    expect(deploymentPastRows([ended], T0)[0]!.duration).toBeUndefined()
  })
})

describe('deploymentGroupPastRows', () => {
  it('shows each project’s result and the worst as the row’s status', () => {
    const be = runAt(8, 'pending', {
      id: 'be',
      projectId: 'be',
      status: 'succeeded',
      updatedAt: T0 + 40 * MIN,
    })
    const web = failedAt(3, { id: 'web', projectId: 'web', updatedAt: T0 + 20 * MIN })
    const rows = deploymentGroupPastRows(
      [
        { id: 'g-old', groupId: 'osc', runIds: ['be'], createdAt: T0 - 10 * MIN },
        { id: 'g-new', groupId: 'osc', runIds: ['be', 'web', 'missing'], createdAt: T0 },
      ],
      { be, web },
      { be: 'compass-be' },
      T0 + 60 * MIN,
    )
    expect(rows[0]).toMatchObject({
      id: 'g-new',
      statusLabel: 'Failed',
      duration: '40m',
      perProject: [
        { projectId: 'be', title: 'compass-be', state: 'done' },
        { projectId: 'web', title: 'web', state: 'failed' },
      ],
    })
    expect(rows[1]).toMatchObject({ id: 'g-old', statusLabel: 'Done' })
  })

  it('counts time to now while a project still runs, and Done for none read', () => {
    const going = runAt(2, 'running', { id: 'go', projectId: 'be' })
    const [row] = deploymentGroupPastRows(
      [{ id: 'g', groupId: 'osc', runIds: ['go'], createdAt: T0 }],
      { go: going },
      {},
      T0 + 2 * MIN,
    )
    expect(row).toMatchObject({ statusLabel: 'Running', duration: '2m' })
    const [empty] = deploymentGroupPastRows(
      [{ id: 'g', groupId: 'osc', runIds: [], createdAt: T0 }],
      {},
      {},
      T0,
    )
    expect(empty).toMatchObject({ statusLabel: 'Done', perProject: [] })
    expect(empty!.duration).toBeUndefined()
  })
})

describe('needs you', () => {
  it('counts each project’s newest run that waits on the person', () => {
    const runs = [
      failedAt(1, { id: 'a-old', projectId: 'a', createdAt: T0 }),
      runAt(1, 'running', { id: 'a-new', projectId: 'a', createdAt: T0 + 1 }),
      { ...awaiting(), id: 'b', projectId: 'b' },
      failedAt(1, { id: 'c', projectId: 'c' }),
    ]
    expect(deploymentNeedsYouCount(runs)).toBe(2)
    expect(isDeploymentNeedsYou({ status: 'running' })).toBe(false)
  })
})

describe('upsertDeploymentRun and sortDeploymentRuns', () => {
  it('keeps what is newer', () => {
    const held = { r: runAt(1, 'running', { id: 'r', updatedAt: T0 + 5 }) }
    expect(upsertDeploymentRun(held, runAt(2, 'running', { id: 'r', updatedAt: T0 + 1 }))).toBe(
      held,
    )
    expect(
      upsertDeploymentRun(held, runAt(2, 'running', { id: 'r', updatedAt: T0 + 5 })).r!.cursor,
    ).toBe(2)
    expect(Object.keys(upsertDeploymentRun(held, runAt(0, 'running', { id: 's' })))).toEqual([
      'r',
      's',
    ])
  })

  it('sorts newest first', () => {
    const a = { createdAt: 1 }
    const b = { createdAt: 2 }
    expect(sortDeploymentRuns([a, b])).toEqual([b, a])
  })
})

describe('the output', () => {
  it('keys a log by run, step and attempt', () => {
    expect(deploymentLogKey('r', 's', 2)).toBe('r:s:2')
  })

  it('counts bytes as UTF-8 does', () => {
    expect(utf8ByteLength('ab')).toBe(2)
    expect(utf8ByteLength('é')).toBe(2)
    expect(utf8ByteLength('✓')).toBe(3)
    expect(utf8ByteLength('😀')).toBe(4)
  })

  it('appends what follows on, keeps what was read, and asks again across a gap', () => {
    const log = { text: 'ab', size: 2 }
    expect(appendDeploymentOutput(log, { offset: 2, chunk: '✓' })).toEqual({ text: 'ab✓', size: 5 })
    expect(appendDeploymentOutput(log, { offset: 0, chunk: 'ab' })).toBe(log)
    expect(appendDeploymentOutput(log, { offset: 1, chunk: 'bc' })).toBe('gap')
    expect(appendDeploymentOutput(log, { offset: 3, chunk: 'd' })).toBe('gap')
  })
})

describe('applyDeploymentAction', () => {
  const now = T0 + MIN

  it('confirms the step waited on and leaves any other', () => {
    const run = awaiting()
    const done = applyDeploymentAction(
      run,
      { kind: 'confirm', runId: 'run-1', stepId: 'push-dev' },
      now,
    )
    expect(done.status).toBe('running')
    expect(done.pendingConfirmation).toBeUndefined()
    expect(done.steps['push-dev']!.status).toBe('running')
    expect(
      applyDeploymentAction(run, { kind: 'confirm', runId: 'run-1', stepId: 'other' }, now),
    ).toBe(run)
    expect(
      applyDeploymentAction(run, { kind: 'confirm', runId: 'other', stepId: 'push-dev' }, now),
    ).toBe(run)
  })

  it('retries only the failed step', () => {
    const run = failedAt(1, { pendingSkip: { stepId: 'slack-tests', error: 'x', askedAt: T0 } })
    const retried = applyDeploymentAction(
      run,
      { kind: 'retry', runId: 'run-1', stepId: 'slack-tests' },
      now,
    )
    expect(retried).toMatchObject({ status: 'running' })
    expect(retried.pendingSkip).toBeUndefined()
    expect(retried.steps['slack-tests']!.status).toBe('running')
    expect(
      applyDeploymentAction(run, { kind: 'retry', runId: 'run-1', stepId: 'release' }, now),
    ).toBe(run)
    const going = runAt(1, 'running')
    expect(
      applyDeploymentAction(going, { kind: 'retry', runId: 'run-1', stepId: 'slack-tests' }, now),
    ).toBe(going)
  })

  it('asks to carry on past a failed optional step, naming the next', () => {
    const run = failedAt(1)
    expect(
      applyDeploymentAction(
        run,
        { kind: 'ask-carry-on', runId: 'run-1', stepId: 'slack-tests' },
        now,
      ).pendingSkip,
    ).toEqual({
      stepId: 'slack-tests',
      error: 'Tests: 4 failing',
      next: 'npm run release:prepare',
      askedAt: now,
    })
    const bare = failedAt(1)
    bare.steps['slack-tests']!.attempts = []
    const last = { ...bare, recipe: { ...bare.recipe, steps: bare.recipe.steps.slice(0, 2) } }
    expect(
      applyDeploymentAction(
        last,
        { kind: 'ask-carry-on', runId: 'run-1', stepId: 'slack-tests' },
        now,
      ).pendingSkip,
    ).toEqual({
      stepId: 'slack-tests',
      error: 'The step failed.',
      askedAt: now,
    })
  })

  it('never asks to carry on past a required step or a step not failed', () => {
    const required = failedAt(2)
    expect(
      applyDeploymentAction(
        required,
        { kind: 'ask-carry-on', runId: 'run-1', stepId: 'release' },
        now,
      ),
    ).toBe(required)
    const going = runAt(1, 'running')
    expect(
      applyDeploymentAction(
        going,
        { kind: 'ask-carry-on', runId: 'run-1', stepId: 'slack-tests' },
        now,
      ),
    ).toBe(going)
    expect(
      applyDeploymentAction(
        failedAt(1),
        { kind: 'ask-carry-on', runId: 'run-1', stepId: 'release' },
        now,
      ).pendingSkip,
    ).toBeUndefined()
  })

  it('carries on only where the ask was made', () => {
    const asked = failedAt(1, { pendingSkip: { stepId: 'slack-tests', error: 'x', askedAt: T0 } })
    const on = applyDeploymentAction(
      asked,
      { kind: 'carry-on', runId: 'run-1', stepId: 'slack-tests' },
      now,
    )
    expect(on).toMatchObject({ status: 'running', cursor: 2 })
    expect(on.pendingSkip).toBeUndefined()
    expect(on.steps['slack-tests']!.status).toBe('skipped')
    const unasked = failedAt(1)
    expect(
      applyDeploymentAction(
        unasked,
        { kind: 'carry-on', runId: 'run-1', stepId: 'slack-tests' },
        now,
      ),
    ).toBe(unasked)
    const moved = { ...asked, cursor: 2 }
    expect(
      applyDeploymentAction(
        moved,
        { kind: 'carry-on', runId: 'run-1', stepId: 'slack-tests' },
        now,
      ),
    ).toBe(moved)
  })

  it('stops a run going on, failing the step at work', () => {
    const stopped = applyDeploymentAction(awaiting(), { kind: 'stop', runId: 'run-1' }, now)
    expect(stopped.status).toBe('stopped')
    expect(stopped.pendingConfirmation).toBeUndefined()
    expect(stopped.steps['push-dev']!.status).toBe('failed')
    const atPending = applyDeploymentAction(
      runAt(2, 'pending'),
      { kind: 'stop', runId: 'run-1' },
      now,
    )
    expect(atPending.steps.release!.status).toBe('pending')
    const failed = applyDeploymentAction(failedAt(1), { kind: 'stop', runId: 'run-1' }, now)
    expect(failed.status).toBe('stopped')
    const pastEnd = applyDeploymentAction(
      runAt(8, 'pending'),
      { kind: 'stop', runId: 'run-1' },
      now,
    )
    expect(pastEnd.status).toBe('stopped')
    const done = runAt(8, 'pending', { status: 'succeeded' })
    expect(applyDeploymentAction(done, { kind: 'stop', runId: 'run-1' }, now)).toBe(done)
  })

  it('leaves a step it does not hold alone', () => {
    const run = awaiting()
    delete (run.steps as Record<string, unknown>)['push-dev']
    expect(
      applyDeploymentAction(run, { kind: 'confirm', runId: 'run-1', stepId: 'push-dev' }, now)
        .steps,
    ).toBe(run.steps)
  })
})

describe('startingDeploymentRun', () => {
  it('shows a start at its first step that runs, the skipped ones off', () => {
    const run = startingDeploymentRun({
      projectId: 'p',
      title: 'P',
      recipe: { ...OSC_RECIPE, steps: [OSC_STEPS[1]!, OSC_STEPS[0]!] },
      skipStepIds: ['slack-tests'],
      now: T0,
      seq: 3,
    })
    expect(run).toMatchObject({
      id: 'starting-p-3',
      status: 'running',
      cursor: 1,
      skippedStepIds: ['slack-tests'],
    })
    expect(run.steps['slack-tests']!.status).toBe('skipped')
    expect(run.steps['checkout-dev']!.status).toBe('running')
    expect(isStartingDeploymentRun(run)).toBe(true)
    expect(isStartingDeploymentRun({ id: 'run-1' })).toBe(false)
  })

  it('starts at the first step when every step is off', () => {
    const run = startingDeploymentRun({
      projectId: 'p',
      title: 'P',
      recipe: ONE_STEP_RECIPE,
      skipStepIds: ['deploy'],
      now: T0,
      seq: 1,
    })
    expect(run.cursor).toBe(0)
  })
})

describe('the recipe problems', () => {
  it('splits a refusal into its problems', () => {
    expect(
      splitDeploymentProblems(
        'Step "a": a push step needs "branch". Step "b": needs a checkout step before it. A deployment recipe needs v1.',
      ),
    ).toEqual([
      'Step "a": a push step needs "branch".',
      'Step "b": needs a checkout step before it.',
      'A deployment recipe needs v1.',
    ])
    expect(splitDeploymentProblems('')).toEqual([])
  })

  it('sorts problems to the step they name', () => {
    expect(deploymentProblemsByStep(['Step "a": x.', 'Step "a": y.', 'Whole.'])).toEqual({
      recipe: ['Whole.'],
      steps: { a: ['Step "a": x.', 'Step "a": y.'] },
    })
  })

  it('checks a draft as the backend does', () => {
    expect(deploymentDraftProblems(OSC_STEPS)).toEqual([])
    expect(deploymentDraftProblems([{ id: 'p', kind: 'push', branch: 'dev' }])).toEqual([
      'Step "p": needs a checkout step before it.',
    ])
  })
})

describe('editing the recipe', () => {
  const steps: DeploymentStep[] = [
    { id: 'command-1', kind: 'command', command: 'a' },
    { id: 'b', kind: 'push', branch: 'dev' },
  ]

  it('adds a command step with a free id', () => {
    expect(addDeploymentStep(steps).at(-1)).toEqual({
      id: 'command-2',
      kind: 'command',
      command: '',
    })
    expect(addDeploymentStep([])).toEqual([{ id: 'command-1', kind: 'command', command: '' }])
  })

  it('removes and moves steps, staying put at an end', () => {
    expect(removeDeploymentStep(steps, 0).map((s) => s.id)).toEqual(['b'])
    expect(moveDeploymentStep(steps, 1, -1).map((s) => s.id)).toEqual(['b', 'command-1'])
    expect(moveDeploymentStep(steps, 0, 1).map((s) => s.id)).toEqual(['b', 'command-1'])
    expect(moveDeploymentStep(steps, 0, -1).map((s) => s.id)).toEqual(['command-1', 'b'])
    expect(moveDeploymentStep(steps, 1, 1).map((s) => s.id)).toEqual(['command-1', 'b'])
    expect(moveDeploymentStep(steps, 5, -1).map((s) => s.id)).toEqual(['command-1', 'b'])
  })

  it('changes a kind keeping only what it takes', () => {
    const full: DeploymentStep = {
      id: 'x',
      kind: 'command',
      label: 'Tests',
      command: 'npm test',
      folder: 'app',
      optional: true,
      fixWithAgent: true,
      timeoutMinutes: 5,
    }
    expect(changeDeploymentStepKind(full, 'wait-ci')).toEqual({
      id: 'x',
      kind: 'wait-ci',
      label: 'Tests',
      optional: true,
      timeoutMinutes: 5,
    })
    expect(
      changeDeploymentStepKind({ id: 'y', kind: 'push', branch: 'dev', confirm: true }, 'merge'),
    ).toEqual({
      id: 'y',
      kind: 'merge',
      confirm: true,
      branch: 'dev',
    })
    expect(
      changeDeploymentStepKind({ id: 'y', kind: 'push', branch: 'dev', confirm: true }, 'checkout'),
    ).toEqual({
      id: 'y',
      kind: 'checkout',
      branch: 'dev',
    })
    expect(changeDeploymentStepKind(full, 'command')).toEqual(full)
    expect(
      changeDeploymentStepKind(
        { id: 'z', kind: 'wait-ci', branch: 'main', slackChannel: '#deploys', timeoutMinutes: 9 },
        'wait-deploy',
      ),
    ).toEqual({
      id: 'z',
      kind: 'wait-deploy',
      service: 'amplify',
      branch: 'main',
      slackChannel: '#deploys',
      timeoutMinutes: 9,
    })
    expect(
      changeDeploymentStepKind(
        {
          id: 'z',
          kind: 'wait-deploy',
          service: 'amplify',
          app: 'd1',
          region: 'eu-west-2',
          branch: 'main',
          slackChannel: '#d',
        },
        'push',
      ),
    ).toEqual({ id: 'z', kind: 'push', branch: 'main' })
  })

  it('edits a deploy step’s app, region, branch, time limit and Slack channel', () => {
    const [view] = deploymentStepEditorViews(
      [{ id: 'd', kind: 'wait-deploy', service: 'amplify', app: 'd1', branch: 'main' }],
      {},
    )
    expect(view!.fields.map((f) => [f.key, f.label, f.value, f.placeholder])).toEqual([
      ['app', 'Amplify app', 'd1', 'd1a2b3c4d5e6f7'],
      ['region', 'Region', '', 'eu-west-2'],
      ['branch', 'Branch', 'main', 'dev'],
      ['timeoutMinutes', 'Time limit (min)', '', '45'],
      ['slackChannel', 'Slack channel', '', '#deploys'],
    ])
    expect(view!.takesConfirm).toBe(false)
    expect(
      setDeploymentStepField(
        { id: 'd', kind: 'wait-deploy', service: 'amplify', app: 'd1', branch: 'main' },
        'slackChannel',
        '#deploys',
      ),
    ).toMatchObject({ slackChannel: '#deploys' })
    const ci = deploymentStepEditorViews([{ id: 'c', kind: 'wait-ci', branch: 'main' }], {})[0]!
    expect(ci.fields.map((f) => f.key)).toEqual(['branch', 'timeoutMinutes', 'slackChannel'])
    expect(ci.fields[1]!.placeholder).toBe('60')
    const command = deploymentStepEditorViews([{ id: 'x', kind: 'command', command: 'ls' }], {})[0]!
    expect(command.fields.find((f) => f.key === 'timeoutMinutes')!.placeholder).toBe('60')
  })

  it('sets a field as typed: empty leaves it out, a time limit is a number', () => {
    const step: DeploymentStep = { id: 'x', kind: 'command', command: 'a', folder: 'f' }
    expect(setDeploymentStepField(step, 'folder', ' ')).toEqual({
      id: 'x',
      kind: 'command',
      command: 'a',
    })
    expect(setDeploymentStepField(step, 'command', '')).toEqual({
      id: 'x',
      kind: 'command',
      command: '',
      folder: 'f',
    })
    expect(setDeploymentStepField(step, 'timeoutMinutes', '15').timeoutMinutes).toBe(15)
    expect(setDeploymentStepField(step, 'timeoutMinutes', 'abc').timeoutMinutes).toBe(0)
    expect(setDeploymentStepField(step, 'label', 'Tests').label).toBe('Tests')
  })

  it('turns a flag on as true and off by leaving it out', () => {
    const step: DeploymentStep = { id: 'x', kind: 'push', branch: 'dev' }
    expect(setDeploymentStepFlag(step, 'confirm', true)).toEqual({ ...step, confirm: true })
    expect(setDeploymentStepFlag({ ...step, confirm: true }, 'confirm', false)).toEqual(step)
  })

  it('shows each step’s fields, flags and the problems naming it', () => {
    const [command, push] = deploymentStepEditorViews(
      [
        {
          id: 'c',
          kind: 'command',
          label: 'Tests',
          command: 'npm test',
          timeoutMinutes: 5,
          fixWithAgent: true,
        },
        { id: 'p', kind: 'push', branch: 'dev', confirm: true, optional: true },
      ],
      { p: ['Step "p": needs a checkout step before it.'] },
    )
    expect(command).toMatchObject({
      number: 1,
      label: 'Tests',
      fixWithAgent: true,
      takesFixWithAgent: true,
      takesConfirm: false,
      problems: [],
    })
    expect(command!.fields.map((f) => [f.key, f.value, f.mono])).toEqual([
      ['command', 'npm test', true],
      ['folder', '', true],
      ['timeoutMinutes', '5', false],
    ])
    expect(push).toMatchObject({
      label: '',
      confirm: true,
      optional: true,
      takesConfirm: true,
      problems: ['Step "p": needs a checkout step before it.'],
    })
  })
})

describe('deploymentStepBody', () => {
  const row = (
    over: Partial<{ id: string; state: DeploymentStepState; attempt: number }> = {},
  ) => ({
    id: 's',
    state: 'done' as DeploymentStepState,
    attempt: 1,
    ...over,
  })
  const failure = { stepId: 's', reason: 'x', environment: false, canCarryOn: true, hint: '' }

  it('opens the confirmation, the failure or the ask on their own step', () => {
    const confirm = deploymentConfirmView(awaiting())!
    expect(deploymentStepBody({ confirm }, row({ id: 'push-dev' }))).toBe('confirm')
    expect(deploymentStepBody({ failure }, row())).toBe('failure')
    const ask = { question: 'q', error: 'e', next: 'n' }
    expect(deploymentStepBody({ failure: { ...failure, ask } }, row())).toBe('carry-on-ask')
    expect(deploymentStepBody({ failure }, row({ id: 'other' }))).toBe('output')
  })

  it('says what a step that is not decided on shows', () => {
    expect(deploymentStepBody({ stoppedAt: 'Stopped at x' }, row({ state: 'stopped' }))).toBe(
      'stopped',
    )
    expect(deploymentStepBody({}, row({ state: 'stopped' }))).toBe('output')
    expect(deploymentStepBody({}, row({ state: 'queued', attempt: 0 }))).toBe('queued')
    expect(deploymentStepBody({}, row({ state: 'skipped', attempt: 0 }))).toBe('skipped')
    expect(deploymentStepBody({}, row({ state: 'carried' }))).toBe('carried')
    expect(deploymentStepBody({}, row({ attempt: 0 }))).toBe('confirmed')
    expect(deploymentStepBody({}, row())).toBe('output')
  })
})

describe('deploymentStepLines', () => {
  const url = 'https://amplify/deploys'
  const at = (over: Partial<DeploymentStepAttempt>): DeploymentStepAttempt => ({
    startedAt: T0,
    logBytes: 0,
    ...over,
  })

  it('shows what a bump did to the version and build, one line per target', () => {
    const app = { label: 'App', from: '5.16.13', to: '5.16.14', buildFrom: 115, buildTo: 116 }
    expect(deploymentStepLines(at({ versions: [app] }))).toEqual([
      { kind: 'version', text: '5.16.13 → 5.16.14 (code 116)', quiet: false },
    ])
    expect(
      deploymentStepLines(
        at({
          versions: [
            { ...app, label: 'Events' },
            { label: 'Onsite', from: '5.16.6', to: '5.16.6', buildFrom: 101, buildTo: 101 },
          ],
        }),
      ),
    ).toEqual([
      { kind: 'version', text: 'Events: 5.16.13 → 5.16.14 (code 116)', quiet: false },
      { kind: 'version', text: 'Onsite: 5.16.6 built again (code 101)', quiet: true },
    ])
  })

  it('shows nothing for a step that watches nothing', () => {
    expect(deploymentStepLines(undefined)).toEqual([])
    expect(deploymentStepLines(at({}))).toEqual([])
  })

  it('shows the deploy waiting for its job, then the job and how it ended, linked', () => {
    expect(deploymentStepLines(at({ deploy: { state: 'pending', url } }))).toEqual([
      { kind: 'deploy', text: 'Waiting for the Amplify job', url, quiet: true },
    ])
    expect(
      deploymentStepLines(at({ deploy: { state: 'passed', url, jobId: '7', status: 'SUCCEED' } })),
    ).toEqual([{ kind: 'deploy', text: 'Amplify job 7 · Deployed', url, quiet: false }])
    expect(
      deploymentStepLines(
        at({ deploy: { state: 'failed', url, jobId: '7', status: 'CANCELLED' } }),
      )[0]!.text,
    ).toBe('Amplify job 7 · Cancelled')
    expect(
      deploymentStepLines(at({ deploy: { state: 'pending', url, jobId: '7', status: 'ODD' } }))[0]!
        .text,
    ).toBe('Amplify job 7 · ODD')
    expect(
      deploymentStepLines(at({ deploy: { state: 'pending', url, jobId: '7' } }))[0]!.text,
    ).toBe('Amplify job 7 · ')
  })

  it('shows the Slack message once seen, and quietly while looking or when there is none', () => {
    const slack = (over: Partial<NonNullable<DeploymentStepAttempt['slack']>>) =>
      deploymentStepLines(at({ slack: { channel: '#deploys', state: 'looking', ...over } }))
    expect(
      slack({ state: 'found', permalink: 'https://slack/p1', line: 'Release v1.2.3 is live' }),
    ).toEqual([
      { kind: 'slack', text: 'Release v1.2.3 is live', url: 'https://slack/p1', quiet: false },
    ])
    expect(slack({ state: 'found' })).toEqual([{ kind: 'slack', text: '#deploys', quiet: false }])
    expect(slack({})).toEqual([{ kind: 'slack', text: 'Looking in #deploys', quiet: true }])
    expect(slack({ state: 'not-found', reason: 'x' })).toEqual([
      { kind: 'slack', text: 'No message in #deploys', quiet: true },
    ])
    expect(slack({ state: 'no-connection' })).toEqual([
      { kind: 'slack', text: 'No Slack connection', quiet: true },
    ])
  })

  it('shows the deploy before the Slack message', () => {
    expect(
      deploymentStepLines(
        at({
          deploy: { state: 'passed', url, jobId: '7', status: 'SUCCEED' },
          slack: { channel: '#d', state: 'looking' },
        }),
      ).map((l) => l.kind),
    ).toEqual(['deploy', 'slack'])
  })
})

describe('sign-ins a deployment asks for', () => {
  const deployStep: DeploymentStep = {
    id: 'deploy',
    kind: 'wait-deploy',
    service: 'amplify',
    app: 'd1',
    branch: 'dev',
    region: 'eu-west-2',
  }
  const DEPLOY_RECIPE = { ...OSC_RECIPE, steps: [...OSC_STEPS, deployStep] }
  const ask = (over: Partial<NonNullable<DeploymentRun['signIn']>> = {}) => ({
    provider: 'aws',
    kind: 'ending-soon' as const,
    reason: 'Your AWS sign-in ends soon and a deploy check is still ahead. Sign in to AWS again.',
    askedAt: T0,
    ...over,
  })

  it('counts a run asking for a sign-in as waiting on the person', () => {
    expect(isDeploymentNeedsYou({ status: 'running', signIn: ask() })).toBe(true)
    expect(isDeploymentNeedsYou({ status: 'running' })).toBe(false)
    expect(deploymentNeedsYouCount([runAt(2, 'running', { signIn: ask() })])).toBe(1)
  })

  it('names a provider as the person reads it', () => {
    expect(deploymentProviderName('aws')).toBe('AWS')
    expect(deploymentProviderName('other')).toBe('other')
  })

  it('shows a run’s ending-soon ask with when it ends, ended or missing; never the hold', () => {
    const recipe = DEPLOY_RECIPE
    const ending = deploymentRunSignInView({ recipe, signIn: ask({ endsAt: T0 + 20 * MIN }) }, T0)
    expect(ending).toMatchObject({
      provider: 'aws',
      kind: 'ending-soon',
      title: 'AWS sign-in ends soon',
      region: 'eu-west-2',
    })
    expect(ending!.line).toMatch(/^Ends \d\d:\d\d\. Your AWS sign-in ends soon/)
    expect(deploymentRunSignInView({ recipe, signIn: ask({ endsAt: T0 - 1 }) }, T0)).toMatchObject({
      title: 'AWS sign-in ended',
      line: ask().reason,
    })
    expect(deploymentRunSignInView({ recipe: OSC_RECIPE, signIn: ask() }, T0)).toEqual({
      provider: 'aws',
      kind: 'ending-soon',
      title: 'Not signed in to AWS',
      line: ask().reason,
    })
    expect(
      deploymentRunSignInView({ recipe, signIn: ask({ kind: 'waiting' }) }, T0),
    ).toBeUndefined()
    expect(deploymentRunSignInView({ recipe }, T0)).toBeUndefined()
    expect(deploymentRunView(runAt(2, 'running', { signIn: ask() }), T0)).toMatchObject({
      needsYou: true,
      signIn: { title: 'Not signed in to AWS' },
    })
  })

  it('finds the region of the first deploy check that names one', () => {
    expect(deploymentSignInRegion([null, OSC_RECIPE, DEPLOY_RECIPE])).toBe('eu-west-2')
    expect(deploymentSignInRegion([OSC_RECIPE, undefined])).toBeUndefined()
  })

  it('shows a start waiting for a sign-in', () => {
    const need = { provider: 'aws', reason: 'Sign in to AWS to start.', neededUntil: T0 }
    expect(deploymentStartSignInView(need, undefined)).toEqual({
      provider: 'aws',
      title: 'Sign in to AWS to start',
      line: 'Sign in to AWS to start.',
      note: 'It starts by itself once you are signed in.',
    })
    expect(deploymentStartSignInView(need, 'eu-west-2').region).toBe('eu-west-2')
  })

  it('lets a start go once a sign-in to the provider lasts until it needs it', () => {
    const need = { provider: 'aws', neededUntil: T0 + 60 * MIN }
    const at = (ms: number) => new Date(ms).toISOString()
    expect(deploymentSignInMet([{ provider: 'aws', signInEndsAt: at(T0 + 60 * MIN) }], need)).toBe(
      true,
    )
    expect(
      deploymentSignInMet([{ provider: 'aws', signInEndsAt: at(T0 + 60 * MIN - 1000) }], need),
    ).toBe(false)
    expect(
      deploymentSignInMet([{ provider: 'slack', signInEndsAt: at(T0 + 24 * 60 * MIN) }], need),
    ).toBe(false)
    expect(deploymentSignInMet([{ provider: 'aws' }], need)).toBe(false)
    expect(deploymentSignInMet([], need)).toBe(false)
  })

  it('reads the sign-in a refusal names, and nothing else', () => {
    const need = { provider: 'aws', reason: 'r', neededUntil: 5 }
    expect(deploymentRefusalSignIn(need)).toEqual(need)
    expect(deploymentRefusalSignIn({ provider: 'aws', reason: 'r' })).toBeUndefined()
    expect(deploymentRefusalSignIn({ provider: 1, reason: 'r', neededUntil: 5 })).toBeUndefined()
    expect(deploymentRefusalSignIn({ provider: 'aws', reason: 2, neededUntil: 5 })).toBeUndefined()
    expect(deploymentRefusalSignIn('x')).toBeUndefined()
    expect(deploymentRefusalSignIn(undefined)).toBeUndefined()
  })

  it('tells each run’s ask once, a later different ask again, and an ask gone unmarked', () => {
    const run = { id: 'r1', title: 'Deploy compass-be', signIn: ask({ endsAt: 9 }) }
    expect(deploymentSignInAskKey(run)).toBe('aws:ending-soon:9')
    expect(deploymentSignInAskKey({})).toBeUndefined()
    const first = deploymentSignInNews(run, new Map())
    expect(first.notification).toEqual({
      title: 'AWS sign-in needed',
      tag: 'deployment-sign-in:r1',
      body: 'Deploy compass-be',
    })
    const again = deploymentSignInNews(run, first.marks)
    expect(again.notification).toBeUndefined()
    expect(again.marks).toBe(first.marks)
    const held = deploymentSignInNews({ ...run, signIn: ask({ kind: 'waiting' }) }, first.marks)
    expect(held.notification).toBeDefined()
    const gone = deploymentSignInNews({ id: 'r1', title: 't' }, held.marks)
    expect(gone.notification).toBeUndefined()
    expect(gone.marks.has('r1')).toBe(false)
    expect(deploymentSignInNews(run, gone.marks).notification).toBeDefined()
    expect(deploymentSignInNews({ id: 'r2', title: 't' }, new Map()).marks.size).toBe(0)
  })
})

describe('starting a run again', () => {
  const stopped = (over: Partial<DeploymentRun> = {}) =>
    runAt(3, 'failed', { status: 'stopped', skippedStepIds: ['slack-tests'], ...over })

  it('starts again only a run that stopped or failed, never one on its way', () => {
    expect(canRestartDeploymentRun({ id: 'a', status: 'stopped' })).toBe(true)
    expect(canRestartDeploymentRun({ id: 'a', status: 'failed' })).toBe(true)
    for (const status of ['running', 'awaiting-confirmation', 'succeeded'] as const)
      expect(canRestartDeploymentRun({ id: 'a', status })).toBe(false)
    expect(canRestartDeploymentRun({ id: 'starting-a-1', status: 'failed' })).toBe(false)
  })

  it('turns off what the run turned off, or what is picked, while the recipe has it optional', () => {
    expect(deploymentRestartSkips(stopped(), OSC_RECIPE, undefined)).toEqual(['slack-tests'])
    expect(deploymentRestartSkips(stopped(), OSC_RECIPE, [])).toEqual([])
    expect(
      deploymentRestartSkips(stopped({ skippedStepIds: ['release'] }), OSC_RECIPE, undefined),
    ).toEqual([])
    expect(deploymentRestartSkips(stopped(), null, undefined)).toEqual([])
  })

  it('shows Start again with the optional steps, off while the project deploys', () => {
    const view = deploymentRestartView(stopped({ groupRunId: 'g1' }), OSC_RECIPE, undefined, {
      busy: false,
      now: T0,
    })
    expect(view).toMatchObject({
      projectId: 'compass-be',
      runId: 'run-1',
      groupRunId: 'g1',
      runCount: 7,
      label: 'Start again',
      canStart: true,
    })
    expect(view!.optionalSteps.map((s) => s.id)).toEqual(['slack-tests'])
    expect(
      deploymentRestartView(stopped(), OSC_RECIPE, undefined, { busy: true, now: T0 })!.canStart,
    ).toBe(false)
    expect(
      deploymentRestartView(stopped(), null, undefined, { busy: false, now: T0 }),
    ).toMatchObject({
      runCount: 0,
      canStart: false,
      optionalSteps: [],
    })
    expect(
      deploymentRestartView(stopped(), OSC_RECIPE, undefined, { busy: false, now: T0 }),
    ).not.toHaveProperty('groupRunId')
    expect(
      deploymentRestartView(runAt(2, 'running'), OSC_RECIPE, undefined, { busy: false, now: T0 }),
    ).toBeUndefined()
  })
})

describe('the agent fixing a step', () => {
  it('shows its round and run on the running step, the fixer’s state and body', () => {
    const run = runAt(1, 'running')
    run.steps['slack-tests']!.attempts[0]!.fixing = {
      round: 2,
      agentRunId: 'agent-9',
      startedAt: T0,
    }
    const row = deploymentStepRows(run.recipe.steps, { run, now: T0 })[1]!
    expect(row).toMatchObject({
      stateLabel: 'Agent fixing',
      fixing: { round: 2, agentRunId: 'agent-9', label: 'An agent is fixing this · round 2' },
    })
    expect(deploymentStepBody({}, row)).toBe('fixing')
    delete run.steps['slack-tests']!.attempts[0]!.fixing!.agentRunId
    expect(deploymentStepRows(run.recipe.steps, { run, now: T0 })[1]!.fixing).toEqual({
      round: 2,
      label: 'An agent is fixing this · round 2',
    })
    const ended = runAt(1, 'failed', { status: 'failed' })
    ended.steps['slack-tests']!.attempts[0]!.fixing = { round: 1, startedAt: T0 }
    expect(
      deploymentStepRows(ended.recipe.steps, { run: ended, now: T0 })[1]!.fixing,
    ).toBeUndefined()
  })

  it('reads the fixer’s last messages from its transcript', () => {
    expect(
      deploymentFixerText(
        [
          { role: 'user', content: 'Fix it' },
          { role: 'assistant', content: ' Reading the output. ' },
          {
            role: 'assistant',
            content: [
              { type: 'text', text: 'Nothing answers at :3000.' },
              { type: 'tool_use' },
              null,
            ],
          },
          { role: 'assistant', content: 42 },
          { role: 'assistant', content: '' },
          { role: 'assistant', content: 'ENVIRONMENT: start compass-be.' },
        ],
        2,
      ),
    ).toBe('Nothing answers at :3000.\n\nENVIRONMENT: start compass-be.')
    expect(deploymentFixerText(undefined, 3)).toBe('')
  })
})

describe('a project started for a step, and a step held for a sign-in', () => {
  it('shows the project starting by its title, else its id', () => {
    const run = runAt(1, 'running')
    run.steps['slack-tests']!.attempts[0]!.starting = {
      projectId: 'be',
      url: 'http://127.0.0.1:3000',
    }
    const row = deploymentStepRows(run.recipe.steps, {
      run,
      now: T0,
      titles: { be: 'compass-be' },
    })[1]!
    expect(row).toMatchObject({
      stateLabel: 'Starting compass-be…',
      starting: { projectId: 'be', url: 'http://127.0.0.1:3000', label: 'Starting compass-be…' },
    })
    expect(deploymentStepBody({}, row)).toBe('starting')
    expect(deploymentStepRows(run.recipe.steps, { run, now: T0 })[1]!.stateLabel).toBe(
      'Starting be…',
    )
    expect(deploymentRunView(run, T0, { be: 'compass-be' }).steps[1]!.stateLabel).toBe(
      'Starting compass-be…',
    )
  })

  it('tags a command that needs a project running', () => {
    const steps: DeploymentStep[] = [
      {
        id: 'c',
        kind: 'command',
        command: 'x',
        needsRunning: [{ projectId: 'be', url: 'http://x' }],
      },
    ]
    expect(deploymentStepRows(steps, { now: T0 })[0]!.tags).toContain('Needs running')
  })

  it('shows a deploy check held for a sign-in as waiting on the person, never failed', () => {
    const recipe = {
      ...OSC_RECIPE,
      steps: [
        OSC_STEPS[0]!,
        {
          id: 'deploy',
          kind: 'wait-deploy' as const,
          service: 'amplify' as const,
          app: 'd1',
          branch: 'dev',
          region: 'eu-west-2',
        },
      ],
    }
    const run = runAt(1, 'waiting', {}, recipe)
    run.steps.deploy!.attempts[0]!.needsSignIn = 'aws'
    const row = deploymentStepRows(recipe.steps, { run, now: T0 })[1]!
    expect(row).toMatchObject({
      state: 'needs',
      stateLabel: 'Waiting for AWS sign-in',
      heldForSignIn: { provider: 'aws', region: 'eu-west-2' },
    })
    expect(deploymentStepBody({}, row)).toBe('sign-in')
    delete run.steps.deploy!.attempts[0]!.needsSignIn
    expect(deploymentStepRows(recipe.steps, { run, now: T0 })[1]!).toMatchObject({
      state: 'checks',
    })
    expect(deploymentStepRows(recipe.steps, { run, now: T0 })[1]!).not.toHaveProperty(
      'heldForSignIn',
    )
  })

  it('shows a failure outside the code as needing the person', () => {
    const run = failedAt(1)
    run.steps['slack-tests']!.attempts[0]!.environment = 'nothing answers at 127.0.0.1:3000'
    run.steps['slack-tests']!.attempts[0]!.error = 'Needs you: nothing answers at 127.0.0.1:3000'
    expect(deploymentFailureView(run)).toMatchObject({
      environment: true,
      reason: 'Needs you: nothing answers at 127.0.0.1:3000',
    })
    expect(deploymentStepState(run, run.recipe.steps[1]!)).toBe('needs')
    expect(deploymentRunView(run, T0)).toMatchObject({ statusLabel: 'Needs you', tone: 'on_hold' })
    expect(deploymentRunView(failedAt(1), T0)).toMatchObject({
      statusLabel: 'Failed',
      tone: 'stuck',
    })
  })
})

describe('the projects a command step needs running, in the editor', () => {
  const command: DeploymentStep = { id: 'tests', kind: 'command', command: 'npm test' }

  it('adds a project to pick, sets its project and url, and takes it out', () => {
    const added = addDeploymentNeed(command)
    expect(added.needsRunning).toEqual([{ projectId: '', url: '' }])
    const picked = setDeploymentNeed(
      setDeploymentNeed(added, 0, 'projectId', 'be'),
      0,
      'url',
      'http://127.0.0.1:3000',
    )
    expect(picked.needsRunning).toEqual([{ projectId: 'be', url: 'http://127.0.0.1:3000' }])
    expect(setDeploymentNeed(picked, 3, 'url', 'x')).toBe(picked)
    expect(setDeploymentNeed(command, 0, 'url', 'x')).toBe(command)
    const two = addDeploymentNeed(picked)
    expect(removeDeploymentNeed(two, 1).needsRunning).toEqual(picked.needsRunning)
    expect(removeDeploymentNeed(picked, 0)).toEqual(command)
    expect(removeDeploymentNeed(command, 0)).toEqual(command)
  })

  it('shows them on a command step only, and keeps them only while it stays a command', () => {
    const needing = { ...command, needsRunning: [{ projectId: 'be', url: 'http://x' }] }
    const [view] = deploymentStepEditorViews([needing], {})
    expect(view).toMatchObject({
      takesNeedsRunning: true,
      needsRunning: [{ projectId: 'be', url: 'http://x' }],
    })
    const [push] = deploymentStepEditorViews([{ id: 'p', kind: 'push', branch: 'dev' }], {})
    expect(push).toMatchObject({ takesNeedsRunning: false, needsRunning: [] })
    expect(changeDeploymentStepKind(needing, 'push')).not.toHaveProperty('needsRunning')
    expect(changeDeploymentStepKind(needing, 'command').needsRunning).toEqual(needing.needsRunning)
  })
})

describe('carrying on past a failed CI wait', () => {
  it('offers Carry on at a failed CI wait, naming what runs next, and asks there', () => {
    const run = failedAt(5)
    run.steps['ci-dev']!.attempts[0]!.error = 'CI failed on dev: Playwright.'
    expect(deploymentFailureView(run)).toMatchObject({
      stepId: 'ci-dev',
      reason: 'CI failed on dev: Playwright.',
      canCarryOn: true,
      hint: 'Retry runs it again. Carry on goes to Merge dev into staging with this step failed.',
    })
    const asked = applyDeploymentAction(
      run,
      { kind: 'ask-carry-on', runId: run.id, stepId: 'ci-dev' },
      T0,
    )
    expect(asked.pendingSkip).toEqual({
      stepId: 'ci-dev',
      error: 'CI failed on dev: Playwright.',
      next: 'Merge dev into staging',
      askedAt: T0,
    })
    expect(deploymentFailureView(asked)!.ask).toEqual({
      question: 'Carry on anyway?',
      error: 'CI failed on dev: Playwright.',
      next: 'Merge dev into staging runs next.',
    })
    const push = failedAt(4)
    expect(deploymentFailureView(push)!.canCarryOn).toBe(false)
    expect(
      applyDeploymentAction(push, { kind: 'ask-carry-on', runId: push.id, stepId: 'push-dev' }, T0),
    ).toBe(push)
  })
})

describe('deploymentStepIsLive', () => {
  it('is live while the step runs or checks, and not once it has ended or before it starts', () => {
    const live = (['running', 'checks'] as const).map((state) => deploymentStepIsLive({ state }))
    const still = (
      ['queued', 'done', 'failed', 'needs', 'skipped', 'carried', 'stopped'] as const
    ).map((state) => deploymentStepIsLive({ state }))
    expect(live).toEqual([true, true])
    expect(still.every((value) => !value)).toBe(true)
  })
})
