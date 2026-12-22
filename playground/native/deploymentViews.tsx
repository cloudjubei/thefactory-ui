import type { ReactNode } from 'react'
import { View } from 'react-native'
import type {
  UseDeploymentRecipeDraft,
  UseGroupDeployment,
  UseProjectDeployment,
} from 'thefactory-ui/headless'
import { RunModelChip } from '../../src/native/compound/chat/signoff'
import DeploymentGroupPage from '../../src/native/compound/deployment/DeploymentGroupPage'
import DeploymentProjectPage from '../../src/native/compound/deployment/DeploymentProjectPage'
import {
  AMPLIFY_RECIPE,
  CARRY_ON_ASKED,
  CI_CARRY_ASKED,
  CI_FAILED,
  ENDING_SOON,
  ENVIRONMENT_FAILED,
  FIXER_CHAT,
  FIXING,
  GROUP_RESTARTED,
  GROUP_RESTARTED_RUNS,
  GROUP_START_ASK,
  GROUP_STOPPED,
  GROUP_STOPPED_RUNS,
  NEEDS_RUNNING_STEPS,
  START_ASK,
  STARTING_NEEDED,
  DEPLOY_EDIT_STEPS,
  DEPLOY_FAILED,
  DEPLOY_PASSED,
  ANDROID_BUILT,
  ANDROID_RECIPE,
  ANDROID_REBUILT_REVEALS,
  ANDROID_BUMP_RECIPE,
  VERSION_ASKING,
  VERSION_BUMPED,
  VERSION_PUSH_REFUSED,
  DEPLOY_SIGN_IN,
  DEPLOY_WAITING,
  DONE,
  FAILED_OPTIONAL,
  FAILED_REQUIRED,
  GROUP_LIVE,
  GROUP_LIVE_RUNS,
  GROUP_PARTLY,
  GROUP_PAST,
  GROUP_PAST_RUNS,
  NO_TESTS_RECIPE,
  PAST,
  REFUSED_PROBLEMS,
  REFUSED_STEPS,
  RELEASE_RECIPE,
  RUNNING,
  STOPPED,
  WAITING_CONFIRM,
  groupDeployment,
  projectDeployment,
  recipeDraft,
} from '../scenes/deploymentFixtures'
import { FAKE_NPM_RELEASE_STEPS, fakeRecipe } from '../../src/fakeBackend/fixtures/deployments'
import { npmRuns } from '../../src/fakeBackend/fixtures/npmReleaseRuns'
import { OnAwsSignIn } from '../scenes/awsSignInFixtures'
import { OnFixtures } from '../scenes/onFixtures'
import type { NativeView } from './views'

const noop = () => {}

function Phone({ children }: { children: ReactNode }) {
  return <View style={{ width: 390, maxWidth: '100%', height: 844 }}>{children}</View>
}

const chip = () => (
  <RunModelChip model={{ tool: 'claude-code', tag: 'CLI', model: 'Opus 5.5', effort: undefined }} />
)

function Project({
  deployment,
  draft = recipeDraft(undefined),
  runId,
}: {
  deployment: UseProjectDeployment
  draft?: UseDeploymentRecipeDraft
  runId?: string
}) {
  return (
    <Phone>
      <DeploymentProjectPage
        deployment={deployment}
        draft={draft}
        renderModelChip={chip}
        {...(runId ? { runId } : {})}
        onOpenRun={noop}
      />
    </Phone>
  )
}

function Group({ deployment }: { deployment: UseGroupDeployment }) {
  return (
    <Phone>
      <DeploymentGroupPage deployment={deployment} renderModelChip={chip} onOpenGroupRun={noop} />
    </Phone>
  )
}

const live = (run: typeof RUNNING) =>
  projectDeployment({ recipe: RELEASE_RECIPE, runs: [run, ...PAST], skips: ['slack-tests'] })

const NPM_RUNS = npmRuns('thefactory-ui')

const PROJECT_STATES: Record<string, () => ReactNode> = {
  'npm-approve': () => (
    <Project
      deployment={projectDeployment({
        recipe: fakeRecipe(FAKE_NPM_RELEASE_STEPS),
        runs: [NPM_RUNS.approve, NPM_RUNS.pastDone],
      })}
    />
  ),
  'empty-recipe': () => <Project deployment={projectDeployment({ recipe: null })} />,
  'recipe-problems': () => (
    <Project
      deployment={projectDeployment({ recipe: null })}
      draft={recipeDraft(REFUSED_STEPS, REFUSED_PROBLEMS)}
    />
  ),
  start: () => (
    <Project
      deployment={projectDeployment({ recipe: RELEASE_RECIPE, runs: PAST, skips: ['slack-tests'] })}
    />
  ),
  running: () => <Project deployment={live(RUNNING)} />,
  'waiting-confirm': () => <Project deployment={live(WAITING_CONFIRM)} />,
  failed: () => <Project deployment={live(FAILED_OPTIONAL)} />,
  'failed-required': () => (
    <Project deployment={projectDeployment({ recipe: NO_TESTS_RECIPE, runs: [FAILED_REQUIRED] })} />
  ),
  'carry-on-asked': () => <Project deployment={live(CARRY_ON_ASKED)} />,
  done: () => (
    <Project
      deployment={projectDeployment({ recipe: RELEASE_RECIPE, runs: [DONE] })}
      runId={DONE.id}
    />
  ),
  stopped: () => (
    <Project
      deployment={projectDeployment({ recipe: RELEASE_RECIPE, runs: [STOPPED] })}
      runId={STOPPED.id}
    />
  ),
  'deploy-waiting': () => (
    <Project deployment={projectDeployment({ recipe: AMPLIFY_RECIPE, runs: [DEPLOY_WAITING] })} />
  ),
  'deploy-passed': () => (
    <Project
      deployment={projectDeployment({ recipe: AMPLIFY_RECIPE, runs: [DEPLOY_PASSED] })}
      runId={DEPLOY_PASSED.id}
    />
  ),
  'build-files': () => (
    <Project
      deployment={projectDeployment({ recipe: ANDROID_RECIPE, runs: [ANDROID_BUILT] })}
      runId={ANDROID_BUILT.id}
    />
  ),
  'build-files-rebuilt': () => (
    <Project
      deployment={projectDeployment({
        recipe: ANDROID_RECIPE,
        runs: [ANDROID_BUILT],
        reveals: ANDROID_REBUILT_REVEALS,
      })}
      runId={ANDROID_BUILT.id}
    />
  ),
  'version-start': () => (
    <Project deployment={projectDeployment({ recipe: ANDROID_BUMP_RECIPE })} />
  ),
  'version-ask': () => (
    <Project
      deployment={projectDeployment({ recipe: ANDROID_BUMP_RECIPE, runs: [VERSION_ASKING] })}
      runId={VERSION_ASKING.id}
    />
  ),
  'version-bumped': () => (
    <Project
      deployment={projectDeployment({ recipe: ANDROID_BUMP_RECIPE, runs: [VERSION_BUMPED] })}
      runId={VERSION_BUMPED.id}
    />
  ),
  'version-push-refused': () => (
    <Project
      deployment={projectDeployment({ recipe: ANDROID_BUMP_RECIPE, runs: [VERSION_PUSH_REFUSED] })}
      runId={VERSION_PUSH_REFUSED.id}
    />
  ),
  'deploy-failed': () => (
    <Project deployment={projectDeployment({ recipe: AMPLIFY_RECIPE, runs: [DEPLOY_FAILED] })} />
  ),
  'deploy-sign-in': () => (
    <OnAwsSignIn standing="not-connected">
      <Project deployment={projectDeployment({ recipe: AMPLIFY_RECIPE, runs: [DEPLOY_SIGN_IN] })} />
    </OnAwsSignIn>
  ),
  'deploy-signed-in': () => (
    <OnAwsSignIn standing="signed-in">
      <Project deployment={projectDeployment({ recipe: AMPLIFY_RECIPE, runs: [DEPLOY_SIGN_IN] })} />
    </OnAwsSignIn>
  ),
  'start-asks-aws': () => (
    <OnAwsSignIn standing="not-connected">
      <Project deployment={projectDeployment({ recipe: AMPLIFY_RECIPE, signInAsk: START_ASK })} />
    </OnAwsSignIn>
  ),
  'ending-soon': () => (
    <OnAwsSignIn standing="signed-in">
      <Project deployment={projectDeployment({ recipe: AMPLIFY_RECIPE, runs: [ENDING_SOON] })} />
    </OnAwsSignIn>
  ),
  'stopped-start-again': () => (
    <Project deployment={projectDeployment({ recipe: RELEASE_RECIPE, runs: [STOPPED, ...PAST] })} />
  ),
  'fixer-working': () => (
    <OnFixtures routes={{ 'POST /api/v1/chats/get': () => FIXER_CHAT }}>
      <Project deployment={projectDeployment({ recipe: RELEASE_RECIPE, runs: [FIXING] })} />
    </OnFixtures>
  ),
  'environment-failed': () => (
    <Project
      deployment={projectDeployment({ recipe: RELEASE_RECIPE, runs: [ENVIRONMENT_FAILED] })}
    />
  ),
  'starting-needed': () => (
    <Project
      deployment={projectDeployment({
        recipe: { version: 1, steps: NEEDS_RUNNING_STEPS, updatedAt: 0 },
        runs: [STARTING_NEEDED],
      })}
    />
  ),
  'ci-failed': () => (
    <Project deployment={projectDeployment({ recipe: RELEASE_RECIPE, runs: [CI_FAILED] })} />
  ),
  'ci-carry-asked': () => (
    <Project deployment={projectDeployment({ recipe: RELEASE_RECIPE, runs: [CI_CARRY_ASKED] })} />
  ),
  'needs-running-edit': () => (
    <Project
      deployment={projectDeployment({ recipe: RELEASE_RECIPE })}
      draft={recipeDraft(NEEDS_RUNNING_STEPS.slice(0, 3))}
    />
  ),
  'deploy-edit': () => (
    <Project
      deployment={projectDeployment({ recipe: AMPLIFY_RECIPE })}
      draft={recipeDraft(DEPLOY_EDIT_STEPS)}
    />
  ),
  'stop-asked': () => (
    <Project
      deployment={projectDeployment({
        recipe: RELEASE_RECIPE,
        runs: [WAITING_CONFIRM, ...PAST],
        stopAsked: WAITING_CONFIRM.id,
      })}
    />
  ),
}

const GROUP_STATES: Record<string, () => ReactNode> = {
  'start-asks-aws': () => (
    <OnAwsSignIn standing="not-connected">
      <Group
        deployment={groupDeployment({
          runs: GROUP_PAST_RUNS,
          groupRuns: [GROUP_PAST],
          signInAsk: GROUP_START_ASK,
        })}
      />
    </OnAwsSignIn>
  ),
  'stopped-member': () => (
    <Group deployment={groupDeployment({ runs: GROUP_STOPPED_RUNS, groupRuns: [GROUP_STOPPED] })} />
  ),
  'restarted-member': () => (
    <Group
      deployment={groupDeployment({ runs: GROUP_RESTARTED_RUNS, groupRuns: [GROUP_RESTARTED] })}
    />
  ),
  start: () => (
    <Group deployment={groupDeployment({ runs: GROUP_PAST_RUNS, groupRuns: [GROUP_PAST] })} />
  ),
  'two-projects': () => (
    <Group
      deployment={groupDeployment({
        runs: [...GROUP_LIVE_RUNS, ...GROUP_PAST_RUNS],
        groupRuns: [GROUP_LIVE, GROUP_PAST],
      })}
    />
  ),
  'not-started': () => (
    <Group
      deployment={groupDeployment({
        runs: [...GROUP_LIVE_RUNS, ...GROUP_PAST_RUNS],
        groupRuns: [GROUP_PARTLY, GROUP_PAST],
      })}
    />
  ),
}

/** The native Deployment pages in the states the web scenes show: `?view=…&state=…`. */
export const DEPLOYMENT_VIEWS: readonly NativeView[] = [
  {
    id: 'deployment-project',
    title: 'Deployment · project',
    render: (address) =>
      (PROJECT_STATES[address.get('state') ?? 'start'] ?? PROJECT_STATES.start!)(),
  },
  {
    id: 'deployment-group',
    title: 'Deployment · group',
    render: (address) =>
      (GROUP_STATES[address.get('state') ?? 'two-projects'] ?? GROUP_STATES['two-projects']!)(),
  },
]
