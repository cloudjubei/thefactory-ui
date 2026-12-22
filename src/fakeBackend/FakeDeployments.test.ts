import { describe, expect, it } from 'vitest'
import { FAKE_ENVIRONMENT_REASON, FakeDeployments, fakeRecipeProblems } from './FakeDeployments'
import {
  FAKE_AWS_SIGN_IN_ERROR,
  FAKE_DEPLOY_SHA,
  FAKE_NPM_FILES,
  FAKE_NPM_RELEASE_STEPS,
  FAKE_ONE_COMMAND_STEPS,
} from './fixtures/deployments'
import { FAKE_GROUP_ID } from './fixtures/projects'

class Refused extends Error {
  readonly status: number
  readonly extra: Record<string, unknown>

  constructor(status: number, message: string, extra: Record<string, unknown> = {}) {
    super(message)
    this.status = status
    this.extra = extra
  }
}

const refuse = (
  status: 400 | 404 | 409,
  message: string,
  extra?: Record<string, unknown>,
): never => {
  throw new Refused(status, message, extra)
}

const refusal = (work: () => unknown) => {
  try {
    work()
  } catch (err) {
    if (err instanceof Refused) return { status: err.status, error: err.message, ...err.extra }
    throw err
  }
  throw new Error('Not refused.')
}

const SIGNED_IN = '2099-12-01T21:41:00.000Z'
const signedIn = () => new FakeDeployments({ awsSignInEndsAt: () => SIGNED_IN })

describe('a version ask', () => {
  const BUMP_STEPS = [
    { id: 'checkout', kind: 'checkout' as const, branch: 'dev' },
    {
      id: 'bump',
      kind: 'bump-version' as const,
      branch: 'dev',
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

  it('asks which version the build is, then bumps to the one picked and goes on', () => {
    const fake = signedIn()
    fake.saveRecipe('thefactory-ui', BUMP_STEPS, refuse)
    const run = fake.start('thefactory-ui', {}, refuse)
    expect(run.status).toBe('awaiting-confirmation')
    expect(run.pendingVersion).toMatchObject({
      stepId: 'bump',
      targets: [{ label: 'App', version: '5.16.13', build: 115, next: '5.16.14', nextBuild: 116 }],
    })
    expect(refusal(() => fake.answerVersion(run.id, { stepId: 'build' }, refuse))).toMatchObject({
      status: 409,
    })
    expect(
      refusal(() =>
        fake.answerVersion(
          run.id,
          { stepId: 'bump', versions: [{ label: 'App', version: '5.16.13' }] },
          refuse,
        ),
      ),
    ).toEqual({ status: 400, error: 'App: The version must be greater than 5.16.13.' })
    const done = fake.answerVersion(
      run.id,
      { stepId: 'bump', versions: [{ label: 'App', version: '5.16.14' }] },
      refuse,
    )
    expect(done.status).toBe('succeeded')
    expect(done.steps.bump!.attempts.at(-1)!.versions).toEqual([
      { label: 'App', from: '5.16.13', to: '5.16.14', buildFrom: 115, buildTo: 116 },
    ])
  })

  it('builds the current version again when asked', () => {
    const fake = signedIn()
    fake.saveRecipe('thefactory-ui', BUMP_STEPS, refuse)
    const run = fake.start('thefactory-ui', {}, refuse)
    const done = fake.answerVersion(run.id, { stepId: 'bump' }, refuse)
    expect(done.steps.bump!.attempts.at(-1)!.versions).toEqual([
      { label: 'App', from: '5.16.13', to: '5.16.13', buildFrom: 115, buildTo: 115 },
    ])
  })
})

describe('showing a built file in Finder', () => {
  it('answers shown for a file the step recorded, and nothing for any other', () => {
    const fake = signedIn()
    const run = fake.run('deploy-web-1')!
    run.steps.deploy!.attempts[0]!.outputs = [
      { path: 'dist/site.zip', absolutePath: '/rt/dist/site.zip', sizeBytes: 9, modifiedAt: 1 },
    ]
    expect(fake.revealOutput('deploy-web-1', 'deploy', 'dist/site.zip')).toEqual({
      revealed: true,
    })
    expect(fake.revealOutput('deploy-web-1', 'deploy', '/rt/dist/site.zip')).toBeUndefined()
    expect(fake.revealOutput('deploy-web-1', 'other', 'dist/site.zip')).toBeUndefined()
    expect(fake.revealOutput('nope', 'deploy', 'dist/site.zip')).toBeUndefined()
  })
})

describe('fakeRecipeProblems', () => {
  it('words what cannot run as the backend does', () => {
    expect(fakeRecipeProblems([])).toEqual(['A deployment recipe needs at least one step.'])
    expect(
      fakeRecipeProblems([
        { id: 'p', kind: 'push', branch: 'dev' },
        { id: 'c', kind: 'checkout' },
        { id: 'w', kind: 'wait-ci', branch: 'main' },
      ]),
    ).toEqual([
      'Step "p": needs a checkout step before it.',
      'Step "c": a checkout step needs "branch".',
      'Step "w": waits on main, but no push or merge before it puts anything there.',
    ])
    expect(fakeRecipeProblems(FAKE_ONE_COMMAND_STEPS)).toEqual([])
  })
})

describe('FakeDeployments', () => {
  it('holds seeded recipes and runs, newest first, and none for a project without', () => {
    const fake = new FakeDeployments()
    expect(fake.recipe('thefactory-tools').recipe?.steps).toHaveLength(10)
    expect(fake.recipe('thefactory-ui').recipe).toBeNull()
    expect(fake.runs('thefactory-tools').runs.map((r) => r.id)).toEqual([
      'deploy-tools-1',
      'deploy-tools-0',
      'deploy-tools-00',
    ])
    expect(fake.run('deploy-tools-0')?.status).toBe('failed')
    expect(fake.run('missing')).toBeUndefined()
  })

  it('saves a recipe that can run, and refuses one that cannot with every problem', () => {
    const fake = new FakeDeployments()
    expect(fake.saveRecipe('thefactory-ui', FAKE_ONE_COMMAND_STEPS, refuse).steps).toEqual(
      FAKE_ONE_COMMAND_STEPS,
    )
    expect(
      refusal(() => fake.saveRecipe('thefactory-ui', [{ id: 'x', kind: 'commit' }], refuse)),
    ).toEqual({
      status: 400,
      error: 'Step "x": a commit step needs "message". Step "x": needs a checkout step before it.',
    })
  })

  it('walks a run to the step it fails at once, then on to the confirmation after a retry', () => {
    const fake = new FakeDeployments()
    const run = fake.start('thefactory-tools', {}, refuse)
    expect(run).toMatchObject({ status: 'failed', cursor: 1 })
    const retried = fake.retry(run.id, { stepId: 'slack-tests' }, refuse)
    expect(retried).toMatchObject({ status: 'awaiting-confirmation', cursor: 4 })
    expect(refusal(() => fake.start('thefactory-tools', {}, refuse))).toMatchObject({
      status: 409,
      error: expect.stringContaining('already deploying'),
    })
    expect(retried.pendingConfirmation).toMatchObject({
      stepId: 'push-dev',
      sha: FAKE_DEPLOY_SHA,
      branch: 'dev',
    })
  })

  it('carries on past an optional step only when asked twice, and never past a required one', () => {
    const fake = new FakeDeployments()
    const run = fake.start('thefactory-tools', {}, refuse)
    const asked = fake.skip(run.id, { stepId: 'slack-tests' }, refuse)
    expect(asked).toMatchObject({
      status: 'failed',
      pendingSkip: { stepId: 'slack-tests', next: 'Prepare release' },
    })
    const on = fake.skip(run.id, { stepId: 'slack-tests' }, refuse)
    expect(on).toMatchObject({ status: 'awaiting-confirmation', cursor: 4 })
    expect(on.steps['slack-tests']!.status).toBe('skipped')

    const required = fake.start('thefactory-backend', {}, refuse)
    expect(required).toMatchObject({ status: 'failed', cursor: 1 })
    expect(refusal(() => fake.skip(required.id, { stepId: 'release' }, refuse)).status).toBe(400)
    expect(refusal(() => fake.retry(required.id, { stepId: 'commit' }, refuse)).status).toBe(409)
  })

  it('shows the Amplify job running, then the deploy passed with the release’s Slack message', () => {
    const fake = signedIn()
    const run = fake.start('overseer-local', {}, refuse)
    for (const stepId of ['push-dev', 'merge-staging', 'merge-main']) {
      expect(run.pendingConfirmation?.stepId).toBe(stepId)
      fake.confirm(run.id, { stepId, sha: FAKE_DEPLOY_SHA }, refuse)
    }
    expect(run.status).toBe('running')
    expect(run.recipe.steps[run.cursor]!.id).toBe('deploy-main')
    expect(run.steps['deploy-main']).toMatchObject({
      status: 'waiting',
      attempts: [{ deploy: { state: 'pending', jobId: '214', status: 'RUNNING' } }],
    })
    expect(run.steps['ci-dev']!.attempts[0]!.slack).toBeUndefined()
    const read = fake.run(run.id)!
    expect(read.status).toBe('succeeded')
    expect(read.steps['deploy-main']!.attempts[0]).toMatchObject({
      summary: 'Amplify job 214 deployed.',
      deploy: { state: 'passed', status: 'SUCCEED' },
      slack: { channel: '#deploys', state: 'found', line: expect.stringContaining('v4.18.0') },
    })
    expect(fake.runs('overseer-local').runs[0]!.status).toBe('succeeded')
  })

  it('holds a deploy that waits on an AWS sign-in, which goes on once retried', () => {
    const fake = new FakeDeployments()
    const run = fake.run('deploy-local-sign-in')!
    expect(run).toMatchObject({ projectId: 'overseer-local', status: 'failed' })
    expect(run.recipe.steps[run.cursor]!.id).toBe('deploy-main')
    expect(run.steps['deploy-main']!.attempts.at(-1)).toMatchObject({
      error: FAKE_AWS_SIGN_IN_ERROR,
      needsSignIn: 'aws',
    })
    fake.retry(run.id, { stepId: 'deploy-main' }, refuse)
    expect(run.status).toBe('succeeded')
    expect(run.steps['deploy-main']!.attempts.at(-1)!.needsSignIn).toBeUndefined()
  })

  it('lets a deploy wait only after its branch was pushed', () => {
    expect(
      fakeRecipeProblems([
        { id: 'c', kind: 'checkout', branch: 'main' },
        { id: 'd', kind: 'wait-deploy', service: 'amplify', branch: 'main' },
      ]),
    ).toEqual([
      'Step "d": a wait-deploy step needs "app".',
      'Step "d": waits on main, but no push or merge before it puts anything there.',
    ])
  })

  it('confirms only the commit it waits on, then waits at the next promotion and ends', () => {
    const fake = new FakeDeployments()
    const run = fake.start('thefactory-tools', { skipStepIds: ['slack-tests'] }, refuse)
    expect(run.status).toBe('awaiting-confirmation')
    expect(
      refusal(() => fake.confirm(run.id, { stepId: 'push-dev', sha: 'other' }, refuse)).status,
    ).toBe(409)
    expect(
      refusal(() => fake.confirm(run.id, { stepId: 'merge-main', sha: FAKE_DEPLOY_SHA }, refuse))
        .status,
    ).toBe(409)
    expect(
      fake.confirm(run.id, { stepId: 'push-dev', sha: FAKE_DEPLOY_SHA }, refuse).pendingConfirmation
        ?.stepId,
    ).toBe('merge-staging')
    fake.confirm(run.id, { stepId: 'merge-staging', sha: FAKE_DEPLOY_SHA }, refuse)
    expect(
      fake.confirm(run.id, { stepId: 'merge-main', sha: FAKE_DEPLOY_SHA }, refuse).status,
    ).toBe('succeeded')
    expect(refusal(() => fake.confirm(run.id, { stepId: 'x', sha: 'y' }, refuse)).status).toBe(409)
    expect(refusal(() => fake.confirm('missing', { stepId: 'x', sha: 'y' }, refuse)).status).toBe(
      409,
    )
  })

  it('stops a run going on or failed, failing the step it waited at', () => {
    const fake = new FakeDeployments()
    const run = fake.start('thefactory-tools', { skipStepIds: ['slack-tests'] }, refuse)
    const stopped = fake.stop(run.id, refuse)
    expect(stopped.status).toBe('stopped')
    expect(stopped.steps['push-dev']).toMatchObject({ status: 'failed' })
    expect(refusal(() => fake.stop(run.id, refuse)).status).toBe(409)
    expect(fake.stop(fake.start('thefactory-backend', {}, refuse).id, refuse).status).toBe(
      'stopped',
    )
    expect(refusal(() => fake.stop('missing', refuse)).status).toBe(409)
  })

  it('reads a step’s output, empty before it ran', () => {
    const fake = new FakeDeployments()
    expect(fake.log('deploy-web-1', 'deploy', undefined)).toMatchObject({
      attempt: 1,
      from: 0,
      text: expect.stringContaining('Uploading'),
    })
    const run = fake.start('thefactory-tools', {}, refuse)
    expect(fake.log(run.id, 'ci-main', 2)).toEqual({ attempt: 2, from: 0, size: 0, text: '' })
    expect(fake.log('missing', 'deploy', 1)).toBeUndefined()
  })

  it('starts a group’s projects that can, naming the ones that cannot and why', () => {
    const fake = new FakeDeployments()
    expect(fake.groupRuns(FAKE_GROUP_ID).groupRuns.map((g) => g.id)).toEqual(['deploy-group-1'])
    const started = fake.startGroup(
      FAKE_GROUP_ID,
      { projects: [{ projectId: 'thefactory-overseer-web' }, { projectId: 'thefactory-ui' }] },
      refuse,
    )
    expect(started.runs.map((r) => [r.projectId, r.status, r.groupRunId])).toEqual([
      ['thefactory-overseer-web', 'failed', started.groupRun.id],
    ])
    expect(started.notStarted).toEqual([
      { projectId: 'thefactory-ui', reason: 'It has no deployment recipe yet.' },
    ])
    expect(started.groupRun.notStarted).toEqual(started.notStarted)
    expect(fake.groupRun(started.groupRun.id)?.runs).toHaveLength(1)
    expect(fake.groupRun('missing')).toBeUndefined()
    expect(
      refusal(() =>
        fake.startGroup(FAKE_GROUP_ID, { projects: [{ projectId: 'thefactory-ui' }] }, refuse),
      ),
    ).toEqual({
      status: 409,
      error: 'thefactory-ui: It has no deployment recipe yet.',
    })
    const all = fake.startGroup(
      FAKE_GROUP_ID,
      { projects: [{ projectId: 'thefactory-overseer-web' }] },
      refuse,
    )
    expect(all.notStarted).toBeUndefined()
  })

  it('fails a step outside the code as needing the person', () => {
    const run = new FakeDeployments().start('thefactory-overseer-web', {}, refuse)
    expect(run.status).toBe('failed')
    expect(run.steps.deploy!.attempts[0]).toMatchObject({
      error: `Needs you: ${FAKE_ENVIRONMENT_REASON}`,
      environment: FAKE_ENVIRONMENT_REASON,
    })
  })

  it('asks for the AWS sign-in before a start that checks a deploy, one for a group', () => {
    let ends: string | undefined
    const fake = new FakeDeployments({ awsSignInEndsAt: () => ends })
    const { signIn } = fake.signInNeed([{ projectId: 'overseer-local' }])
    expect(signIn).toMatchObject({
      provider: 'aws',
      reason: expect.stringContaining('Sign in to AWS'),
    })
    expect(fake.signInNeed([{ projectId: 'thefactory-tools' }, { projectId: 'nope' }])).toEqual({
      signIn: null,
    })
    expect(refusal(() => fake.start('overseer-local', {}, refuse))).toEqual({
      status: 409,
      error: signIn!.reason,
      signIn,
    })
    expect(
      refusal(() =>
        fake.startGroup(
          FAKE_GROUP_ID,
          { projects: [{ projectId: 'overseer-local' }, { projectId: 'thefactory-tools' }] },
          refuse,
        ),
      ),
    ).toMatchObject({ status: 409, signIn })
    ends = SIGNED_IN
    expect(fake.signInNeed([{ projectId: 'overseer-local' }])).toEqual({ signIn: null })
    expect(fake.start('overseer-local', {}, refuse).status).toBe('awaiting-confirmation')
  })

  it('holds a deploy check without a sign-in, asking for it, and goes on once signed in', () => {
    let ends: string | undefined = SIGNED_IN
    const fake = new FakeDeployments({ awsSignInEndsAt: () => ends })
    const run = fake.start('overseer-local', {}, refuse)
    ends = undefined
    for (const stepId of ['push-dev', 'merge-staging', 'merge-main'])
      fake.confirm(run.id, { stepId, sha: FAKE_DEPLOY_SHA }, refuse)
    expect(run).toMatchObject({ status: 'running', signIn: { provider: 'aws', kind: 'waiting' } })
    expect(run.steps['deploy-main']).toMatchObject({
      status: 'waiting',
      attempts: [{ needsSignIn: 'aws' }],
    })
    expect(fake.run(run.id)!.status).toBe('running')
    ends = SIGNED_IN
    const after = fake.run(run.id)!
    expect(after.signIn).toBeUndefined()
    expect(after.steps['deploy-main']!.attempts[0]).toMatchObject({
      deploy: { status: 'RUNNING' },
      signInHeldMs: expect.any(Number),
    })
    expect(after.steps['deploy-main']!.attempts[0]).not.toHaveProperty('needsSignIn')
    expect(fake.run(run.id)!.status).toBe('succeeded')
    const other = new FakeDeployments()
    const stopped = other.start('thefactory-tools', {}, refuse)
    stopped.signIn = { provider: 'aws', kind: 'ending-soon', reason: 'r', askedAt: 1 }
    expect(other.stop(stopped.id, refuse).signIn).toBeUndefined()
  })

  it('starts a stopped or not-started project again in its group deployment, in its place', () => {
    const fake = signedIn()
    const started = fake.startGroup(
      FAKE_GROUP_ID,
      { projects: [{ projectId: 'thefactory-tools' }, { projectId: 'thefactory-ui' }] },
      refuse,
    )
    const groupRunId = started.groupRun.id
    const [tools] = started.runs
    expect(refusal(() => fake.start('thefactory-backend', { groupRunId }, refuse))).toMatchObject({
      status: 400,
    })
    expect(
      refusal(() => fake.start('thefactory-tools', { groupRunId: 'nope' }, refuse)),
    ).toMatchObject({ status: 404 })
    fake.retry(tools!.id, { stepId: 'slack-tests' }, refuse)
    expect(refusal(() => fake.start('thefactory-tools', { groupRunId }, refuse))).toMatchObject({
      status: 409,
      error: expect.stringContaining('still deploying in that group deployment'),
    })
    fake.stop(tools!.id, refuse)
    const again = fake.start('thefactory-tools', { groupRunId }, refuse)
    expect(again.groupRunId).toBe(groupRunId)
    expect(fake.groupRun(groupRunId)!.groupRun).toMatchObject({
      runIds: [again.id],
      earlierRunIds: [tools!.id],
    })
    fake.saveRecipe(
      'thefactory-ui',
      [{ id: 'c', kind: 'command', command: 'x', folder: '/srv' }],
      refuse,
    )
    const ui = fake.start('thefactory-ui', { groupRunId }, refuse)
    expect(fake.groupRun(groupRunId)!.groupRun).toMatchObject({ runIds: [again.id, ui.id] })
    expect(fake.groupRun(groupRunId)!.groupRun).not.toHaveProperty('notStarted')
  })

  it('takes the projects a command needs running, and refuses them anywhere else or malformed', () => {
    const base = [{ id: 'c', kind: 'checkout' as const, branch: 'dev' }]
    expect(
      fakeRecipeProblems([
        ...base,
        {
          id: 't',
          kind: 'command',
          command: 'x',
          needsRunning: [{ projectId: 'be', url: 'http://127.0.0.1:3000' }],
        },
      ]),
    ).toEqual([])
    expect(
      fakeRecipeProblems([
        ...base,
        { id: 't', kind: 'command', command: 'x', needsRunning: [] },
        {
          id: 'u',
          kind: 'command',
          command: 'x',
          needsRunning: [
            { projectId: '', url: 'http://x' },
            { projectId: 'be', url: 'ftp://x' },
          ],
        },
        {
          id: 'p',
          kind: 'push',
          branch: 'dev',
          needsRunning: [{ projectId: 'be', url: 'http://x' }],
        },
      ]),
    ).toEqual([
      'Step "t": "needsRunning" must list at least one project and its url.',
      'Step "u": each of "needsRunning" names a project (projectId) and its url, nothing else.',
      'Step "u": "ftp://x" is not an http or https url.',
      'Step "p": a push step does not take "needsRunning".',
    ])
  })

  it('carries on past a failed CI wait when asked twice, never past another required step', () => {
    const fake = new FakeDeployments()
    const run = fake.start('thefactory-backend', {}, refuse)
    fake.retry(run.id, { stepId: 'release' }, refuse)
    fake.confirm(run.id, { stepId: 'push-dev', sha: FAKE_DEPLOY_SHA }, refuse)
    const at = run.recipe.steps.findIndex((s) => s.id === 'ci-dev')
    run.cursor = at
    run.status = 'failed'
    run.steps['ci-dev'] = {
      status: 'failed',
      attempts: [{ startedAt: 1, logBytes: 0, error: 'CI failed on dev: Playwright.' }],
    }
    fake.skip(run.id, { stepId: 'ci-dev' }, refuse)
    expect(run.pendingSkip).toMatchObject({
      stepId: 'ci-dev',
      error: 'CI failed on dev: Playwright.',
    })
    fake.skip(run.id, { stepId: 'ci-dev' }, refuse)
    expect(run.steps['ci-dev']!.status).toBe('skipped')
  })

  describe('publishing to npm', () => {
    const npmFake = () => {
      const fake = new FakeDeployments()
      fake.saveRecipe('thefactory-ui', FAKE_NPM_RELEASE_STEPS, refuse)
      return fake
    }

    it('reads the package a publish puts out, none for a recipe that publishes nothing', () => {
      const fake = npmFake()
      expect(fake.package('thefactory-ui')).toEqual({
        package: { name: 'thefactory-ui', version: '0.4.2', source: 'clone' },
      })
      expect(fake.package('thefactory-tools')).toEqual({ package: null })
      expect(fake.package('nope')).toEqual({ package: null })
    })

    it('waits at the publish with the version picked and the files, then records the release', () => {
      const fake = npmFake()
      const run = fake.start('thefactory-ui', { version: 'minor' }, refuse)
      expect(run).toMatchObject({ status: 'awaiting-confirmation', version: 'minor' })
      expect(run.pendingConfirmation).toMatchObject({
        stepId: 'publish',
        sha: FAKE_DEPLOY_SHA,
        commits: [],
        publish: {
          package: 'thefactory-ui',
          from: '0.4.2',
          version: '0.5.0',
          files: FAKE_NPM_FILES,
        },
      })
      const published = fake.confirm(run.id, { stepId: 'publish', sha: FAKE_DEPLOY_SHA }, refuse)
      expect(published.release).toEqual({
        package: 'thefactory-ui',
        version: '0.5.0',
        url: 'https://www.npmjs.com/package/thefactory-ui/v/0.5.0',
        tag: 'v0.5.0',
        branch: 'main',
      })
      expect(published.steps.publish).toMatchObject({
        status: 'passed',
        attempts: [{ sha: FAKE_DEPLOY_SHA, publish: { version: '0.5.0', files: FAKE_NPM_FILES } }],
      })
      expect(published.status).toBe('awaiting-confirmation')
      expect(published.pendingConfirmation).toMatchObject({
        stepId: 'bump',
        branch: 'dev',
        bumps: [
          { projectId: 'thefactory-overseer-web', state: 'changed', from: '^0.4.2', to: '^0.5.0' },
          { projectId: 'overseer-local', state: 'changed', from: '~0.4.0', to: '^0.5.0' },
        ],
      })
      const bumped = fake.confirm(
        run.id,
        { stepId: 'bump', sha: published.pendingConfirmation!.sha },
        refuse,
      )
      expect(bumped.status).toBe('succeeded')
      expect(bumped.steps.bump!.attempts.at(-1)!.bumps!.map((b) => b.state)).toEqual([
        'pushed',
        'pushed',
      ])
    })

    it('publishes a patch by default and an exact version as typed', () => {
      expect(
        npmFake().start('thefactory-ui', {}, refuse).pendingConfirmation?.publish?.version,
      ).toBe('0.4.3')
      expect(
        npmFake().start('thefactory-ui', { version: '1.0.0-rc.1' }, refuse).pendingConfirmation
          ?.publish?.version,
      ).toBe('1.0.0-rc.1')
    })

    it('ends a dry run at its publish, listing the files and publishing nothing', () => {
      const run = npmFake().start('thefactory-ui', { version: 'major', dryRun: true }, refuse)
      expect(run).toMatchObject({ status: 'succeeded', dryRun: true })
      expect(run.release).toBeUndefined()
      expect(run.pendingConfirmation).toBeUndefined()
      expect(run.steps.publish!.attempts[0]!.publish).toEqual({
        package: 'thefactory-ui',
        from: '0.4.2',
        version: '1.0.0',
        files: FAKE_NPM_FILES,
        dryRun: true,
      })
      expect(run.steps.bump!.status).toBe('skipped')
    })

    it('refuses a version or dry run for a recipe that publishes nothing, or a bad version', () => {
      expect(
        refusal(() =>
          new FakeDeployments().start('thefactory-overseer-web', { dryRun: true }, refuse),
        ),
      ).toMatchObject({ status: 400, error: expect.stringContaining('publish-npm') })
      expect(
        refusal(() => npmFake().start('thefactory-ui', { version: 'soon' }, refuse)),
      ).toMatchObject({ status: 400, error: expect.stringContaining('"soon" is not a version') })
    })

    it('takes the npm kinds in a recipe, a bump only after a publish', () => {
      expect(fakeRecipeProblems(FAKE_NPM_RELEASE_STEPS)).toEqual([])
      expect(
        fakeRecipeProblems([
          { id: 'c', kind: 'checkout', branch: 'main' },
          { id: 'b', kind: 'bump-dependents' },
        ]),
      ).toEqual([
        'Step "b": a bump-dependents step needs "branch".',
        'Step "b": needs a publish-npm step before it, whose version it moves to.',
      ])
    })
  })
})
