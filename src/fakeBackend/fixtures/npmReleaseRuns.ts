import type { DeploymentRun, DeploymentVersionBump } from 'thefactory-tools/types'
import { FakeDeployments } from '../FakeDeployments'
import { FAKE_DEPLOY_SHA, FAKE_NPM_RELEASE_STEPS } from './deployments'

/** npm's approval page as the fake backend names it: a made-up address, never opened. */
export const FAKE_NPM_APPROVAL_URL = 'https://www.npmjs.com/auth/cli/fake-approval'

/** A confirmed publish npm holds for the person's approval in their browser. */
function awaitingApproval(confirmed: DeploymentRun): DeploymentRun {
  const run = structuredClone(confirmed)
  const publish = run.steps.publish!
  const attempt = publish.attempts.at(-1)!
  delete run.pendingConfirmation
  run.status = 'running'
  publish.status = 'running'
  if (attempt.publish)
    attempt.publish.approval = { url: FAKE_NPM_APPROVAL_URL, askedAt: run.updatedAt }
  return run
}

const refuse = (_status: number, message: string): never => {
  throw new Error(message)
}

/** A project's npm release by the fake backend, started at `version` and waiting for the person's confirm. */
export function npmReleaseAwaitingConfirm(
  projectId: string,
  version: DeploymentVersionBump,
): DeploymentRun {
  const fake = new FakeDeployments()
  fake.saveRecipe(projectId, FAKE_NPM_RELEASE_STEPS, refuse)
  return fake.start(projectId, { version }, refuse)
}

/** The fake backend's npm deployments of a project, walked as a person would: each stage a copy of the run then. */
export function npmRuns(projectId: string) {
  const fake = new FakeDeployments()
  fake.saveRecipe(projectId, FAKE_NPM_RELEASE_STEPS, refuse)
  const copy = (run: DeploymentRun): DeploymentRun => structuredClone(run)
  const released = fake.start(projectId, { version: 'patch' }, refuse)
  fake.confirm(released.id, { stepId: 'publish', sha: FAKE_DEPLOY_SHA }, refuse)
  const bumpSha = fake.run(released.id)!.pendingConfirmation!.sha
  const pastDone = copy(fake.confirm(released.id, { stepId: 'bump', sha: bumpSha }, refuse))
  const live = fake.start(projectId, { version: 'minor' }, refuse)
  const confirm = copy(live)
  const approve = awaitingApproval(confirm)
  const bump = copy(fake.confirm(live.id, { stepId: 'publish', sha: FAKE_DEPLOY_SHA }, refuse))
  const sha = bump.pendingConfirmation!.sha
  const done = copy(fake.confirm(live.id, { stepId: 'bump', sha }, refuse))
  const dry = copy(fake.start(projectId, { version: 'major', dryRun: true }, refuse))
  return { pastDone, confirm, approve, bump, done, dry }
}
