import type { DeploymentRecipe, DeploymentRun, DeploymentStep } from 'thefactory-tools/types'
import {
  deploymentGroupPageView,
  deploymentGroupRunStacks,
  deploymentProblemsByStep,
  deploymentProjectPageView,
  deploymentRunView,
  deploymentStepEditorViews,
  NO_LAUNCH_AGENT_PICK,
  type DeploymentGroupRunRecord,
  type DeploymentNotStarted,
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
  FAKE_DEPLOY_AT,
  FAKE_RELEASE_NO_TESTS_STEPS,
  FAKE_RELEASE_STEPS,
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

const actions = (): DeploymentRunActions => ({
  confirm: resolved,
  retry: resolved,
  askCarryOn: resolved,
  carryOn: resolved,
  requestStop: noop,
  cancelStop: noop,
  confirmStop: resolved,
  openStep: noop,
  logOf: (_runId, stepId) => FAKE_STEP_OUTPUT[stepId] ?? '',
  acting: () => false,
  dismissError: noop,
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
  watched?: string[]
  skips?: string[]
  stopAsked?: string
  error?: string
}): UseProjectDeployment {
  const runs = input.runs ?? []
  const stopRun = runs.find((r) => r.id === input.stopAsked)
  return {
    ...actions(),
    loaded: true,
    error: input.error ?? null,
    page: deploymentProjectPageView({
      recipe: input.recipe,
      runs,
      watched: input.watched ?? [],
      skips: input.skips ?? [],
      now: DEPLOY_NOW,
    }),
    steps: input.recipe?.steps ?? [],
    recipeProblems: [],
    savingRecipe: false,
    saveRecipe: resolved,
    clearRecipeProblems: noop,
    toggleSkip: noop,
    modelChip: chipSlot,
    start: resolved,
    stopAsked: stopRun ? deploymentRunView(stopRun, DEPLOY_NOW) : undefined,
    runView: (runId) => {
      const run = runs.find((r) => r.id === runId)
      return run ? deploymentRunView(run, DEPLOY_NOW) : undefined
    },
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

export { CARRY_ON_ASKED, FAILED_OPTIONAL, FAILED_REQUIRED, PAST, WAITING_CONFIRM }
