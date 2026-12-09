import type { DeploymentRun } from 'thefactory-tools/types'
import { FakeDeployments } from '../FakeDeployments'
import { FAKE_DEPLOY_SHA, FAKE_NPM_RELEASE_STEPS } from './deployments'

const refuse = (_status: number, message: string): never => {
  throw new Error(message)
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
  const bump = copy(fake.confirm(live.id, { stepId: 'publish', sha: FAKE_DEPLOY_SHA }, refuse))
  const sha = bump.pendingConfirmation!.sha
  const done = copy(fake.confirm(live.id, { stepId: 'bump', sha }, refuse))
  const dry = copy(fake.start(projectId, { version: 'major', dryRun: true }, refuse))
  return { pastDone, confirm, bump, done, dry }
}
