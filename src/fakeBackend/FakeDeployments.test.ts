import { describe, expect, it } from 'vitest'
import { FakeDeployments, fakeRecipeProblems } from './FakeDeployments'
import {
  FAKE_AWS_SIGN_IN_ERROR,
  FAKE_DEPLOY_SHA,
  FAKE_ONE_COMMAND_STEPS,
} from './fixtures/deployments'
import { FAKE_GROUP_ID } from './fixtures/projects'

class Refused extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

const refuse = (status: 400 | 409, message: string): never => {
  throw new Refused(status, message)
}

const refusal = (work: () => unknown) => {
  try {
    work()
  } catch (err) {
    if (err instanceof Refused) return { status: err.status, error: err.message }
    throw err
  }
  throw new Error('Not refused.')
}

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
    const fake = new FakeDeployments()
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
      ['thefactory-overseer-web', 'succeeded', started.groupRun.id],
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
})
