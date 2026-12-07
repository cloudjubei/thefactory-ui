import type { DeploymentRun } from 'thefactory-tools/types'
import { FakeDeployments } from '../FakeDeployments'

const refuse = (_status: 400 | 404 | 409, message: string): never => {
  throw new Error(message)
}

/** A run of the release recipe walked by the fake as a person would: started, then each decision. */
function walked(
  projectId: string,
  decide: (fake: FakeDeployments, run: DeploymentRun) => DeploymentRun,
  skips: string[] = [],
) {
  const fake = new FakeDeployments()
  const run = fake.start(projectId, { skipStepIds: skips }, refuse)
  return decide(fake, run)
}

/** Failed at its optional tests step: Retry and Carry on. */
export const FAILED_OPTIONAL = walked('thefactory-tools', (_, run) => run)
/** Carry on asked once: the run waits for the second press. */
export const CARRY_ON_ASKED = walked('thefactory-tools', (fake, run) =>
  fake.skip(run.id, { stepId: 'slack-tests' }, refuse),
)
/** Failed at a required step: Retry and Stop only. */
export const FAILED_REQUIRED = walked('thefactory-backend', (_, run) => run)
/** Waiting for the person to confirm pushing dev, the exact commit shown. */
export const WAITING_CONFIRM = walked('thefactory-tools', (_, run) => run, ['slack-tests'])
/** Waiting at the second promotion. */
export const WAITING_STAGING = walked(
  'thefactory-tools',
  (fake, run) =>
    fake.confirm(run.id, { stepId: 'push-dev', sha: run.pendingConfirmation!.sha }, refuse),
  ['slack-tests'],
)

/** The seeded past runs of the fake's first project. */
export const PAST = new FakeDeployments().runs('thefactory-tools').runs
