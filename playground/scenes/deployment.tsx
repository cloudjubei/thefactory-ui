import { DeploymentGroupPage, DeploymentProjectPage, ModelChip } from 'thefactory-ui/web'
import type {
  UseDeploymentRecipeDraft,
  UseGroupDeployment,
  UseProjectDeployment,
} from 'thefactory-ui/headless'
import type { DeploymentStep } from 'thefactory-tools/types'
import type { Scene, SceneState } from '../showcase/types'
import { OnAwsSignIn } from './awsSignInFixtures'
import { OnFixtures } from './onFixtures'
import {
  AMPLIFY_RECIPE,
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
  CARRY_ON_ASKED,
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
  LONG_BUILD_OUTPUT,
  RUNNING,
  STOPPED,
  WAITING_CONFIRM,
  groupDeployment,
  projectDeployment,
  recipeDraft,
} from './deploymentFixtures'

const noop = () => {}

const fakeRecipeOf = (steps: DeploymentStep[]) => ({ version: 1 as const, steps, updatedAt: 0 })

export function Chip() {
  return (
    <ModelChip
      editable
      model="claude-opus-5-5"
      activeConfig={{
        id: 'cfg-1',
        name: 'Claude Opus',
        provider: 'anthropic',
        model: 'claude-opus-5-5',
      }}
      recents={[]}
      configs={[]}
      onPick={noop}
      onOpenSettings={noop}
      getPrice={async () => undefined}
      useCli
      onToggleUseCli={noop}
      enabledClis={['claude-code']}
      activeCli="claude-code"
      onPickCli={noop}
      cliModels={[{ id: 'claude-opus-5-5', label: 'Opus 5.5', cli: 'claude-code' }]}
      onPickCliModel={noop}
    />
  )
}

export function Project({
  deployment,
  draft = recipeDraft(undefined),
  runId,
}: {
  deployment: UseProjectDeployment
  draft?: UseDeploymentRecipeDraft
  runId?: string
}) {
  return (
    <DeploymentProjectPage
      deployment={deployment}
      draft={draft}
      renderModelChip={() => <Chip />}
      {...(runId ? { runId } : {})}
      onOpenRun={noop}
      onBack={noop}
    />
  )
}

function Group({
  deployment,
  groupRunId,
}: {
  deployment: UseGroupDeployment
  groupRunId?: string
}) {
  return (
    <DeploymentGroupPage
      deployment={deployment}
      renderModelChip={() => <Chip />}
      {...(groupRunId ? { groupRunId } : {})}
      onOpenGroupRun={noop}
      onBack={noop}
    />
  )
}

const live = (run: typeof RUNNING) =>
  projectDeployment({ recipe: RELEASE_RECIPE, runs: [run, ...PAST], skips: ['slack-tests'] })

/** Every decided state of a project's Deployment page, as design B draws them. */
export const DEPLOYMENT_PROJECT_STATES: SceneState[] = [
  {
    id: 'empty-recipe',
    title: 'No recipe yet',
    description: 'A project with no recipe: nothing to start until steps are added.',
    render: () => <Project deployment={projectDeployment({ recipe: null })} />,
  },
  {
    id: 'recipe-problems',
    title: 'Recipe refused',
    description: 'The editor open on steps the backend refused, each problem on the step it names.',
    render: () => (
      <Project
        deployment={projectDeployment({ recipe: null })}
        draft={recipeDraft(REFUSED_STEPS, REFUSED_PROBLEMS)}
      />
    ),
  },
  {
    id: 'start',
    title: 'Ready to start',
    description: 'The recipe with its optional tests step turned off, the agent chip and Start.',
    render: () => (
      <Project
        deployment={projectDeployment({
          recipe: RELEASE_RECIPE,
          runs: PAST,
          skips: ['slack-tests'],
        })}
      />
    ),
  },
  {
    id: 'running',
    title: 'Running, output streaming',
    description: 'The current step open with its output as it streams in; Start off while it runs.',
    render: () => <Project deployment={live(RUNNING)} />,
  },
  {
    id: 'running-follow',
    title: 'Running, following the output',
    description:
      'Output longer than its block keeps its last line in view; the arrow-to-line button stops and starts that, and scrolling up stops it. Each step shows a chevron: down when open.',
    render: () => <Project deployment={{ ...live(RUNNING), logOf: () => LONG_BUILD_OUTPUT }} />,
  },
  {
    id: 'waiting-confirm',
    title: 'Waiting for you to confirm',
    description:
      'Push dev, on its own step: what it does, the exact commit, the commits it carries.',
    render: () => <Project deployment={live(WAITING_CONFIRM)} />,
  },
  {
    id: 'failed',
    title: 'Failed at an optional step',
    description: 'The output, why it failed, Retry, Carry on and Stop deployment.',
    render: () => <Project deployment={live(FAILED_OPTIONAL)} />,
  },
  {
    id: 'failed-required',
    title: 'Failed at a required step',
    description: 'No Carry on past a required step: Retry or Stop only.',
    render: () => (
      <Project
        deployment={projectDeployment({ recipe: NO_TESTS_RECIPE, runs: [FAILED_REQUIRED] })}
      />
    ),
  },
  {
    id: 'carry-on-asked',
    title: 'Carry on asked',
    description: 'The first Carry on asks once more, naming the error and what runs next.',
    render: () => <Project deployment={live(CARRY_ON_ASKED)} />,
  },
  {
    id: 'done',
    title: 'Done',
    description: 'A finished deployment opened from the past list.',
    render: () => (
      <Project
        deployment={projectDeployment({ recipe: RELEASE_RECIPE, runs: [DONE] })}
        runId={DONE.id}
      />
    ),
  },
  {
    id: 'stopped',
    title: 'Stopped',
    description: 'A stopped deployment opened: where it stopped, and that nothing is undone.',
    render: () => (
      <Project
        deployment={projectDeployment({ recipe: RELEASE_RECIPE, runs: [STOPPED] })}
        runId={STOPPED.id}
      />
    ),
  },
  {
    id: 'deploy-waiting',
    title: 'Deploy on Amplify, still running',
    description:
      'The deploy step waits on the Amplify job of the commit this run put on main: the job, its status and a link to it.',
    render: () => (
      <Project deployment={projectDeployment({ recipe: AMPLIFY_RECIPE, runs: [DEPLOY_WAITING] })} />
    ),
  },
  {
    id: 'deploy-passed',
    title: 'Deployed, Slack message seen',
    description:
      'The job deployed; the release’s message in the Slack channel is linked under the step, with its first line.',
    render: () => (
      <Project
        deployment={projectDeployment({ recipe: AMPLIFY_RECIPE, runs: [DEPLOY_PASSED] })}
        runId={DEPLOY_PASSED.id}
      />
    ),
  },
  {
    id: 'build-files',
    title: 'Built files, shown in Finder',
    description:
      'Option A, a file line: under each done build step, the file it built — its name as a link and a folder button, both showing it in Finder, selected — with its size.',
    render: () => (
      <Project
        deployment={projectDeployment({ recipe: ANDROID_RECIPE, runs: [ANDROID_BUILT] })}
        runId={ANDROID_BUILT.id}
      />
    ),
  },
  {
    id: 'build-files-rebuilt',
    title: 'Built file rebuilt since',
    description:
      'The test APK was just shown in Finder (its folder button marked); the event APK was rebuilt by a newer deployment, so showing it is refused on its own line.',
    render: () => (
      <Project
        deployment={projectDeployment({
          recipe: ANDROID_RECIPE,
          runs: [ANDROID_BUILT],
          reveals: ANDROID_REBUILT_REVEALS,
        })}
        runId={ANDROID_BUILT.id}
      />
    ),
  },
  {
    id: 'version-start',
    title: 'Version bump on the start form',
    description:
      'The optional Bump version step on the start form, with its switch: turned off, the run builds the current version again.',
    render: () => <Project deployment={projectDeployment({ recipe: ANDROID_BUMP_RECIPE })} />,
  },
  {
    id: 'version-ask',
    title: 'Which version is this build?',
    description:
      'Option A, ask in the run: the run stops at the bump with the next patch typed in and the build going up by one; Bump to it and build, Build the current version again, or Stop the deployment.',
    render: () => (
      <Project
        deployment={projectDeployment({ recipe: ANDROID_BUMP_RECIPE, runs: [VERSION_ASKING] })}
        runId={VERSION_ASKING.id}
      />
    ),
  },
  {
    id: 'version-bumped',
    title: 'Version bumped, builds done',
    description:
      'The bump’s done line reads 5.16.13 → 5.16.14 (code 116); each build lists the file it built.',
    render: () => (
      <Project
        deployment={projectDeployment({ recipe: ANDROID_BUMP_RECIPE, runs: [VERSION_BUMPED] })}
        runId={VERSION_BUMPED.id}
      />
    ),
  },
  {
    id: 'version-push-refused',
    title: 'Bump push refused: branch moved',
    description:
      'Someone pushed to the branch after the checkout: the bump’s push is refused, never forced; Retry runs again from the checkout and asks again.',
    render: () => (
      <Project
        deployment={projectDeployment({
          recipe: ANDROID_BUMP_RECIPE,
          runs: [VERSION_PUSH_REFUSED],
        })}
        runId={VERSION_PUSH_REFUSED.id}
      />
    ),
  },
  {
    id: 'deploy-failed',
    title: 'Deploy failed',
    description:
      'The Amplify job failed: the step fails naming the job, linked; Retry waits again.',
    render: () => (
      <Project deployment={projectDeployment({ recipe: AMPLIFY_RECIPE, runs: [DEPLOY_FAILED] })} />
    ),
  },
  {
    id: 'start-asks-aws',
    title: 'Start asks for AWS first',
    description:
      'The recipe checks an Amplify deploy and there is no AWS sign-in that lasts to it: Start asks to sign in first, and starts by itself once signed in.',
    render: () => (
      <OnAwsSignIn standing="not-connected">
        <Project deployment={projectDeployment({ recipe: AMPLIFY_RECIPE, signInAsk: START_ASK })} />
      </OnAwsSignIn>
    ),
  },
  {
    id: 'ending-soon',
    title: 'AWS sign-in ends soon',
    description:
      'A deploy check is still ahead and the AWS sign-in ends within half an hour: the run asks to sign in again ahead of time, above its steps.',
    render: () => (
      <OnAwsSignIn standing="signed-in">
        <Project deployment={projectDeployment({ recipe: AMPLIFY_RECIPE, runs: [ENDING_SOON] })} />
      </OnAwsSignIn>
    ),
  },
  {
    id: 'deploy-sign-in',
    title: 'Deploy check waiting for AWS sign-in',
    description:
      'The deploy check found no AWS sign-in: it holds instead of failing, its time limit paused, with Sign in to AWS in place; it carries on by itself once signed in.',
    render: () => (
      <OnAwsSignIn standing="not-connected">
        <Project
          deployment={projectDeployment({ recipe: AMPLIFY_RECIPE, runs: [DEPLOY_SIGN_IN] })}
        />
      </OnAwsSignIn>
    ),
  },
  {
    id: 'deploy-signed-in',
    title: 'Signed in, about to carry on',
    description:
      'Signed in to AWS while the deploy check still holds: nothing to press, it carries on at its next look.',
    render: () => (
      <OnAwsSignIn standing="signed-in">
        <Project
          deployment={projectDeployment({ recipe: AMPLIFY_RECIPE, runs: [DEPLOY_SIGN_IN] })}
        />
      </OnAwsSignIn>
    ),
  },
  {
    id: 'stopped-start-again',
    title: 'Stopped, Start again',
    description:
      'The newest run stays with how it ended; a stopped one offers Start again in place, its optional steps as it had them, with the agent chip.',
    render: () => (
      <Project
        deployment={projectDeployment({ recipe: RELEASE_RECIPE, runs: [STOPPED, ...PAST] })}
      />
    ),
  },
  {
    id: 'fixer-working',
    title: 'An agent is fixing a step',
    description:
      'The failing command went to an agent: the step shows it from the moment it starts, its round, and what it says as it works.',
    render: () => (
      <OnFixtures routes={{ 'POST /api/v1/chats/get': () => FIXER_CHAT }}>
        <Project deployment={projectDeployment({ recipe: RELEASE_RECIPE, runs: [FIXING] })} />
      </OnFixtures>
    ),
  },
  {
    id: 'environment-failed',
    title: 'Needs you: outside the code',
    description:
      'The fixer found the failure outside the code — nothing answers where the tests reach — changed nothing, and the step asks the person, with Retry.',
    render: () => (
      <Project
        deployment={projectDeployment({ recipe: RELEASE_RECIPE, runs: [ENVIRONMENT_FAILED] })}
      />
    ),
  },
  {
    id: 'starting-needed',
    title: 'Starting a project the step needs',
    description:
      'The tests need TheFactory Backend answering: Overseer starts it from its own deployment clone first, its output streaming in.',
    render: () => (
      <Project
        deployment={projectDeployment({
          recipe: fakeRecipeOf(NEEDS_RUNNING_STEPS),
          runs: [STARTING_NEEDED],
        })}
      />
    ),
  },
  {
    id: 'ci-failed',
    title: 'CI failed: Carry on offered',
    description:
      'Playwright failed on dev while the backend it tests against was mid-deploy: a failed CI wait offers Carry on beside Retry.',
    render: () => (
      <Project deployment={projectDeployment({ recipe: RELEASE_RECIPE, runs: [CI_FAILED] })} />
    ),
  },
  {
    id: 'ci-carry-asked',
    title: 'CI failed: Carry on asked',
    description:
      'The first Carry on asks once more, naming the failing CI and the merge into staging that runs next.',
    render: () => (
      <Project deployment={projectDeployment({ recipe: RELEASE_RECIPE, runs: [CI_CARRY_ASKED] })} />
    ),
  },
  {
    id: 'needs-running-edit',
    title: 'Editing what a step needs running',
    description:
      'A command step names the projects of the group it needs answering, each with its url; Overseer starts the ones that do not answer.',
    render: () => (
      <Project
        deployment={projectDeployment({ recipe: RELEASE_RECIPE })}
        draft={recipeDraft(NEEDS_RUNNING_STEPS.slice(0, 3))}
      />
    ),
  },
  {
    id: 'deploy-edit',
    title: 'Editing a deploy step',
    description:
      'Deploy on Amplify in the editor: the app, region, branch, time limit and the Slack channel to link the release from.',
    render: () => (
      <Project
        deployment={projectDeployment({ recipe: AMPLIFY_RECIPE })}
        draft={recipeDraft(DEPLOY_EDIT_STEPS)}
      />
    ),
  },
  {
    id: 'stop-asked',
    title: 'Stop asks first',
    overlay: true,
    description: 'Stop always confirms: Keep going or Stop.',
    render: () => (
      <Project
        deployment={projectDeployment({
          recipe: RELEASE_RECIPE,
          runs: [WAITING_CONFIRM, ...PAST],
          stopAsked: WAITING_CONFIRM.id,
        })}
      />
    ),
  },
]

/** Every decided state of a group's Deployment page. */
export const DEPLOYMENT_GROUP_STATES: SceneState[] = [
  {
    id: 'start-asks-aws',
    title: 'Group start asks for AWS once',
    description:
      'A deploy check in the picked projects needs the AWS sign-in: one ask covers the whole group start, which goes by itself once signed in.',
    render: () => (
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
  },
  {
    id: 'stopped-member',
    title: 'A stopped project keeps its card',
    description:
      'One project of the group deployment was stopped while the other runs on: it keeps its card, Cancelled, and offers Start again in its place.',
    render: () => (
      <Group
        deployment={groupDeployment({ runs: GROUP_STOPPED_RUNS, groupRuns: [GROUP_STOPPED] })}
      />
    ),
  },
  {
    id: 'restarted-member',
    title: 'Started again, earlier run kept',
    description:
      'The stopped project started again in the same group deployment: its card shows the new run, the stopped one a press away.',
    render: () => (
      <Group
        deployment={groupDeployment({ runs: GROUP_RESTARTED_RUNS, groupRuns: [GROUP_RESTARTED] })}
      />
    ),
  },
  {
    id: 'start',
    title: 'Start several projects',
    description:
      'Pick projects, each with its own optional steps; one without a recipe cannot be picked.',
    render: () => (
      <Group deployment={groupDeployment({ runs: GROUP_PAST_RUNS, groupRuns: [GROUP_PAST] })} />
    ),
  },
  {
    id: 'two-projects',
    title: 'Two projects in different states',
    description:
      'One waits for its own confirmation, the other runs; each folded around where it is.',
    render: () => (
      <Group
        deployment={groupDeployment({
          runs: [...GROUP_LIVE_RUNS, ...GROUP_PAST_RUNS],
          groupRuns: [GROUP_LIVE, GROUP_PAST],
        })}
      />
    ),
  },
  {
    id: 'not-started',
    title: 'One project not started',
    description:
      'A group start that started the projects it could, naming the one it could not and why.',
    render: () => (
      <Group
        deployment={groupDeployment({
          runs: [...GROUP_LIVE_RUNS, ...GROUP_PAST_RUNS],
          groupRuns: [GROUP_PARTLY, GROUP_PAST],
        })}
      />
    ),
  },
]

export const DEPLOYMENT_SCENES: Scene[] = [
  {
    id: 'deployment-project',
    title: 'Deployment · project',
    component: 'DeploymentProjectPage',
    group: 'Project',
    kind: 'screen',
    wide: true,
    description:
      'A project’s Deployment page (design B, step list): the recipe and start, the run live with its decisions on the step they belong to, and the deployments before.',
    states: DEPLOYMENT_PROJECT_STATES,
  },
  {
    id: 'deployment-group',
    title: 'Deployment · group',
    component: 'DeploymentGroupPage',
    group: 'Project',
    kind: 'screen',
    wide: true,
    description:
      'A group’s Deployment page: each project’s steps with its own confirmations and Stop, the projects it could not start, and the start of several at once.',
    states: DEPLOYMENT_GROUP_STATES,
  },
]
