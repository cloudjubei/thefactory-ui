import type {
  DeploymentOutputEvent,
  DeploymentRecipe,
  DeploymentRun,
  DeploymentSignInNeed,
  DeploymentStep,
  DeploymentStepAttempt,
  DeploymentStepKind,
} from 'thefactory-tools/types'
import {
  DEPLOYMENT_CI_DEFAULT_TIMEOUT_MINUTES,
  DEPLOYMENT_COMMAND_DEFAULT_TIMEOUT_MINUTES,
  DEPLOYMENT_DEPLOY_DEFAULT_TIMEOUT_MINUTES,
  DEPLOYMENT_STOPPED_SUMMARY,
} from 'thefactory-tools/constants'
import {
  deploymentRecipeProblems,
  deploymentStepTitle,
  deploymentVersionProblem,
  isDeploymentCarryOnStep,
  isDeploymentRunActive,
} from 'thefactory-tools/utils'
import {
  DEPLOYMENT_ALL_DONE,
  DEPLOYMENT_CARRY_ON_LAST,
  DEPLOYMENT_CARRY_ON_NEXT,
  DEPLOYMENT_CARRY_ON_QUESTION,
  DEPLOYMENT_CONFIRM_MERGE_BUTTON,
  DEPLOYMENT_CONFIRM_MERGE_QUESTION,
  DEPLOYMENT_CONFIRM_PUSH_BUTTON,
  DEPLOYMENT_CONFIRM_PUSH_QUESTION,
  DEPLOYMENT_DEFAULT_DEPLOY_SERVICE,
  DEPLOYMENT_DEPLOYING,
  DEPLOYMENT_FAIL_HINT_CARRY,
  DEPLOYMENT_FAIL_HINT_RETRY,
  DEPLOYMENT_FAILED_FALLBACK,
  DEPLOYMENT_FIELD_COPY,
  DEPLOYMENT_FOLD_AROUND,
  DEPLOYMENT_JOB_LINE,
  DEPLOYMENT_JOB_WAITING,
  DEPLOYMENT_KIND_ALWAYS_CONFIRMS,
  DEPLOYMENT_KIND_FIELDS,
  DEPLOYMENT_KIND_TAKES_CONFIRM,
  DEPLOYMENT_KIND_TAKES_FIX,
  DEPLOYMENT_KIND_TAKES_NEEDS_RUNNING,
  DEPLOYMENT_NEW_STEP_KIND,
  DEPLOYMENT_NO_RECIPE_BLOCK,
  DEPLOYMENT_ONE_AT_A_TIME,
  DEPLOYMENT_RUN_STATUS_VIEW,
  DEPLOYMENT_SHORT_SHA_LENGTH,
  DEPLOYMENT_SLACK_LOOKING,
  DEPLOYMENT_SLACK_NO_CONNECTION,
  DEPLOYMENT_SLACK_NOT_FOUND,
  DEPLOYMENT_START,
  DEPLOYMENT_START_DRY_RUN,
  DEPLOYMENT_STARTING_ID_PREFIX,
  DEPLOYMENT_STEP_STATE_LABEL,
  DEPLOYMENT_STOPPED_AT,
  DEPLOYMENT_TAG_AGENT,
  DEPLOYMENT_TAG_CHECKS,
  DEPLOYMENT_TAG_CONFIRM,
  DEPLOYMENT_TAG_DEPLOY,
  DEPLOYMENT_TAG_OPTIONAL,
  DEPLOYMENT_TAG_SLACK,
  DEPLOYMENT_FIXING,
  DEPLOYMENT_FIXING_STATE,
  DEPLOYMENT_SIGN_IN_ENDED,
  DEPLOYMENT_SIGN_IN_ENDING,
  DEPLOYMENT_SIGN_IN_ENDS_AT,
  DEPLOYMENT_SIGN_IN_GOES_ON,
  DEPLOYMENT_SIGN_IN_MISSING,
  DEPLOYMENT_SIGN_IN_NOTIFICATION_TAG,
  DEPLOYMENT_SIGN_IN_NOTIFICATION_TITLE,
  DEPLOYMENT_SIGN_IN_TO_START,
  DEPLOYMENT_START_AGAIN,
  DEPLOYMENT_STARTING_PROJECT,
  DEPLOYMENT_TAG_NEEDS_RUNNING,
  DEPLOYMENT_WAITING_SIGN_IN,
  DEPLOYMENT_VERSION_BUILD,
  DEPLOYMENT_VERSION_BUMP,
  DEPLOYMENT_VERSION_KEEP,
  DEPLOYMENT_VERSION_KEPT_LINE,
  DEPLOYMENT_VERSION_LINE,
  DEPLOYMENT_VERSION_QUESTION,
  DEPLOYMENT_VERSION_STOP,
} from './deploymentConstants'
import type {
  DeploymentAction,
  DeploymentAgentFields,
  DeploymentConfirmView,
  DeploymentFailureView,
  DeploymentGroupRunRecord,
  DeploymentLogState,
  DeploymentPastRowView,
  DeploymentRecipeView,
  DeploymentReleasePick,
  DeploymentOutputFileView,
  DeploymentRestartView,
  DeploymentRunSignInView,
  DeploymentSignInNotification,
  DeploymentStartSignInView,
  DeploymentRunRecord,
  DeploymentRunView,
  DeploymentStageView,
  DeploymentStepBodyKind,
  DeploymentStepEditorView,
  DeploymentStepFieldKey,
  DeploymentStepLineView,
  DeploymentStepRowView,
  DeploymentStepState,
  DeploymentVersionAnswerView,
  DeploymentVersionAskView,
} from './deploymentTypes'
import {
  deploymentBumpConfirmParts,
  deploymentPublishConfirmParts,
  deploymentPublishApproval,
  deploymentReleaseCard,
  deploymentReleaseStartView,
} from './deploymentNpm'
import type { LaunchAgentPick } from './launchAgentPickTypes'
import { launchAgentPickMetadata } from './launchAgentPick'
import { clockOf, providerSignInSpec } from './providerSignIn'
import type { ProviderSignInConnection } from './providerSignInTypes'
import { formatBytes } from './path'
import { formatDurationMs, timeAgo } from './time'

const DAY_MS = 24 * 60 * 60 * 1000
const SECOND_MS = 1000

/** A time as its chip shows it; none under a second. Pure. */
function deploymentDuration(ms: number): string | undefined {
  return ms < SECOND_MS ? undefined : formatDurationMs(ms)
}

/** The agent fields a start sends for the chip's pick, named as the backend's launches. Pure. */
export function deploymentAgentFields(pick: LaunchAgentPick): DeploymentAgentFields {
  const { cliModel, ...rest } = launchAgentPickMetadata(pick)
  return { ...rest, ...(cliModel ? { model: cliModel } : {}) }
}

/** When something happened, from `now`: minutes, hours, then days ago. Pure. */
export function deploymentWhen(now: number, then: number): string {
  const days = Math.floor(Math.max(0, now - then) / DAY_MS)
  if (days === 0) return timeAgo(now, then)
  return days === 1 ? 'yesterday' : `${days} days ago`
}

export function shortSha(sha: string): string {
  return sha.slice(0, DEPLOYMENT_SHORT_SHA_LENGTH)
}

/**
 * Whether a run waits on the person: a confirmation, a failed step to decide
 * on, or a sign-in it asks for. Pure.
 */
export function isDeploymentNeedsYou(run: Pick<DeploymentRun, 'status' | 'signIn'>): boolean {
  return run.status === 'awaiting-confirmation' || run.status === 'failed' || !!run.signIn
}

/** What the person reads a sign-in provider as. Pure. */
export function deploymentProviderName(provider: string): string {
  return providerSignInSpec(provider)?.name ?? provider
}

function heldForSignIn(
  run: DeploymentRun,
  step: DeploymentStep,
): { provider: string; region?: string } | undefined {
  const state = run.steps[step.id]
  const provider = state?.attempts.at(-1)?.needsSignIn
  if (state?.status !== 'waiting' || !provider) return undefined
  return { provider, ...(step.region ? { region: step.region } : {}) }
}

function stepCarriedOn(run: DeploymentRun, stepId: string): boolean {
  return run.decisions.some((d) => d.action === 'skip' && d.stepId === stepId)
}

/** What a step of a run shows. Pure. */
export function deploymentStepState(run: DeploymentRun, step: DeploymentStep): DeploymentStepState {
  const state = run.steps[step.id]
  switch (state?.status) {
    case 'running':
      return 'running'
    case 'waiting':
      if (heldForSignIn(run, step)) return 'needs'
      return step.kind === 'wait-ci' || step.kind === 'wait-deploy' ? 'checks' : 'needs'
    case 'passed':
      return 'done'
    case 'failed':
      if (state.attempts.at(-1)?.error === DEPLOYMENT_STOPPED_SUMMARY) return 'stopped'
      return state.attempts.at(-1)?.environment ? 'needs' : 'failed'
    case 'skipped':
      return stepCarriedOn(run, step.id) ? 'carried' : 'skipped'
    default:
      return run.status === 'stopped' && run.recipe.steps[run.cursor]?.id === step.id
        ? 'stopped'
        : 'queued'
  }
}

/** The branch each step works on, as a divider where it changes: "On dev", "Into staging". Pure. */
export function deploymentStages(
  steps: readonly DeploymentStep[],
): Array<DeploymentStageView | undefined> {
  const stages: Array<DeploymentStageView | undefined> = []
  let branch: string | undefined
  let count = 0
  for (const step of steps) {
    const next = step.kind === 'checkout' || step.kind === 'merge' ? step.branch : branch
    if (next !== undefined && next !== branch) {
      stages.push({ label: count === 0 ? `On ${next}` : `Into ${next}` })
      count += 1
    } else {
      stages.push(undefined)
    }
    branch = next
  }
  return count > 1 ? stages : stages.map(() => undefined)
}

function stepTags(step: DeploymentStep): string[] {
  const tags: string[] = []
  if (step.optional) tags.push(DEPLOYMENT_TAG_OPTIONAL)
  if (step.fixWithAgent) tags.push(DEPLOYMENT_TAG_AGENT)
  if (step.kind === 'wait-ci') tags.push(DEPLOYMENT_TAG_CHECKS)
  if (step.kind === 'wait-deploy') tags.push(DEPLOYMENT_TAG_DEPLOY)
  if (step.slackChannel) tags.push(DEPLOYMENT_TAG_SLACK)
  if (step.needsRunning?.length) tags.push(DEPLOYMENT_TAG_NEEDS_RUNNING)
  if (step.confirm || DEPLOYMENT_KIND_ALWAYS_CONFIRMS.includes(step.kind))
    tags.push(DEPLOYMENT_TAG_CONFIRM)
  return tags
}

function stepDetail(step: DeploymentStep): string | undefined {
  if (step.kind === 'command') {
    if (step.label) return step.command
    return step.folder ? `in ${step.folder}` : undefined
  }
  if (step.kind === 'wait-deploy') return [step.app, step.region].filter(Boolean).join(' · ')
  return undefined
}

/** What a step's attempt saw of its deploy and its Slack message, as lines under it. Pure. */
export function deploymentStepLines(
  attempt: DeploymentStepAttempt | undefined,
): DeploymentStepLineView[] {
  const lines: DeploymentStepLineView[] = []
  const versions = attempt?.versions ?? []
  for (const change of versions) {
    const kept = change.to === change.from
    const text = kept
      ? DEPLOYMENT_VERSION_KEPT_LINE(change.from, change.buildTo)
      : DEPLOYMENT_VERSION_LINE(change.from, change.to, change.buildTo)
    lines.push({
      kind: 'version',
      text: versions.length > 1 ? `${change.label}: ${text}` : text,
      quiet: kept,
    })
  }
  const deploy = attempt?.deploy
  if (deploy) {
    lines.push(
      deploy.jobId
        ? {
            kind: 'deploy',
            text: DEPLOYMENT_JOB_LINE(deploy.jobId, deploy.status ?? ''),
            url: deploy.url,
            quiet: false,
          }
        : { kind: 'deploy', text: DEPLOYMENT_JOB_WAITING, url: deploy.url, quiet: true },
    )
  }
  const slack = attempt?.slack
  if (slack) {
    switch (slack.state) {
      case 'found':
        lines.push({
          kind: 'slack',
          text: slack.line || slack.channel,
          ...(slack.permalink ? { url: slack.permalink } : {}),
          quiet: false,
        })
        break
      case 'looking':
        lines.push({ kind: 'slack', text: DEPLOYMENT_SLACK_LOOKING(slack.channel), quiet: true })
        break
      case 'not-found':
        lines.push({ kind: 'slack', text: DEPLOYMENT_SLACK_NOT_FOUND(slack.channel), quiet: true })
        break
      case 'no-connection':
        lines.push({ kind: 'slack', text: DEPLOYMENT_SLACK_NO_CONNECTION, quiet: true })
        break
    }
  }
  return lines
}

/** The files an attempt built, each with its name and size in words. Pure. */
export function deploymentOutputFiles(
  attempt: DeploymentStepAttempt | undefined,
): DeploymentOutputFileView[] {
  return (attempt?.outputs ?? []).map((file) => ({
    path: file.path,
    name: file.path.split('/').at(-1) ?? file.path,
    size: formatBytes(file.sizeBytes) ?? '',
  }))
}

/** Where a built file's Finder state is kept. Pure. */
export function deploymentRevealKey(runId: string, stepId: string, path: string): string {
  return `${runId}:${stepId}:${path}`
}

function attemptDuration(run: DeploymentRun, stepId: string, now: number): string | undefined {
  const attempt = run.steps[stepId]?.attempts.at(-1)
  if (!attempt) return undefined
  return deploymentDuration((attempt.endedAt ?? now) - attempt.startedAt)
}

/**
 * A recipe's steps as rows: on the start form (`run` absent, `skips` the steps
 * turned off) or in a run, each with its state, time and stage divider. Pure.
 */
export function deploymentStepRows(
  steps: readonly DeploymentStep[],
  input: {
    run?: DeploymentRun
    skips?: readonly string[]
    now: number
    titles?: Readonly<Record<string, string>>
  },
): DeploymentStepRowView[] {
  const stages = deploymentStages(steps)
  const { run, now } = input
  const skips = new Set(input.skips ?? [])
  return steps.map((step, index) => {
    const state: DeploymentStepState = run
      ? deploymentStepState(run, step)
      : skips.has(step.id)
        ? 'skipped'
        : 'queued'
    const attempts = run?.steps[step.id]?.attempts ?? []
    const duration =
      run && (state === 'done' || state === 'running' || state === 'checks')
        ? attemptDuration(run, step.id, now)
        : undefined
    const detail = stepDetail(step)
    const stage = stages[index]
    const last = attempts.at(-1)
    const live = run !== undefined && run.steps[step.id]?.status === 'running'
    const fixing = live && last?.fixing ? last.fixing : undefined
    const starting = live && last?.starting ? last.starting : undefined
    const held = run ? heldForSignIn(run, step) : undefined
    const startingTitle = starting ? (input.titles?.[starting.projectId] ?? starting.projectId) : ''
    const release = run ? deploymentReleaseCard(run, step) : undefined
    const approval = run ? deploymentPublishApproval(run, step) : undefined
    const stateLabel = held
      ? DEPLOYMENT_WAITING_SIGN_IN(deploymentProviderName(held.provider))
      : starting
        ? DEPLOYMENT_STARTING_PROJECT(startingTitle)
        : fixing
          ? DEPLOYMENT_FIXING_STATE
          : state === 'checks' && step.kind === 'wait-deploy'
            ? DEPLOYMENT_DEPLOYING
            : DEPLOYMENT_STEP_STATE_LABEL[state]
    return {
      id: step.id,
      number: index + 1,
      title: deploymentStepTitle(step),
      ...(detail ? { detail } : {}),
      tags: stepTags(step),
      state,
      stateLabel,
      ...(duration ? { duration } : {}),
      ...(stage ? { stage } : {}),
      optional: step.optional === true,
      current: run !== undefined && isDeploymentRunActiveOrFailed(run) && run.cursor === index,
      hasOutput: attempts.some((a) => a.logBytes > 0),
      attempt: attempts.length,
      lines: deploymentStepLines(last),
      outputs: state === 'done' ? deploymentOutputFiles(last) : [],
      ...(fixing
        ? {
            fixing: {
              round: fixing.round,
              ...(fixing.agentRunId ? { agentRunId: fixing.agentRunId } : {}),
              label: DEPLOYMENT_FIXING(fixing.round),
            },
          }
        : {}),
      ...(starting
        ? {
            starting: {
              projectId: starting.projectId,
              url: starting.url,
              label: DEPLOYMENT_STARTING_PROJECT(startingTitle),
            },
          }
        : {}),
      ...(held ? { heldForSignIn: held } : {}),
      ...(release ? { release } : {}),
      ...(approval ? { approval } : {}),
    }
  })
}

function isDeploymentRunActiveOrFailed(run: DeploymentRun): boolean {
  return isDeploymentRunActive(run.status) || run.status === 'failed'
}

function nextStepTitle(run: DeploymentRun): string | undefined {
  const next = run.recipe.steps
    .slice(run.cursor + 1)
    .find((s) => run.steps[s.id]?.status !== 'skipped')
  return next ? deploymentStepTitle(next) : undefined
}

/**
 * The confirmation a run waits on: the question, what it does and the exact
 * commit; a publish with its version, tag and files, a bump with each project
 * it moves. Pure.
 */
export function deploymentConfirmView(
  run: DeploymentRun,
  titles?: Readonly<Record<string, string>>,
): DeploymentConfirmView | undefined {
  const pending = run.pendingConfirmation
  if (run.status !== 'awaiting-confirmation' || !pending) return undefined
  const step = run.recipe.steps.find((s) => s.id === pending.stepId)
  const merge = step?.kind === 'merge' && step.from
  const npm = deploymentPublishConfirmParts(pending) ?? deploymentBumpConfirmParts(pending, titles)
  return {
    stepId: pending.stepId,
    question: merge
      ? DEPLOYMENT_CONFIRM_MERGE_QUESTION(step.from!, pending.branch)
      : DEPLOYMENT_CONFIRM_PUSH_QUESTION(pending.branch),
    what: pending.what,
    branch: pending.branch,
    sha: pending.sha,
    shortSha: shortSha(pending.sha),
    commits: pending.commits.map((c) => ({ ...c, shortSha: shortSha(c.sha) })),
    button: merge
      ? DEPLOYMENT_CONFIRM_MERGE_BUTTON
      : DEPLOYMENT_CONFIRM_PUSH_BUTTON(pending.branch),
    ...npm,
  }
}

/** The failed step a run stopped at: why, the choices, and the carry-on ask when made. Pure. */
export function deploymentFailureView(run: DeploymentRun): DeploymentFailureView | undefined {
  if (run.status !== 'failed') return undefined
  const step = run.recipe.steps[run.cursor]
  if (!step) return undefined
  const last = run.steps[step.id]?.attempts.at(-1)
  const reason = last?.error ?? DEPLOYMENT_FAILED_FALLBACK
  const signIn = last?.needsSignIn
    ? { provider: last.needsSignIn, ...(step.region ? { region: step.region } : {}) }
    : undefined
  const canCarryOn = isDeploymentCarryOnStep(step)
  const environment = !!last?.environment
  const next = nextStepTitle(run)
  const ask =
    canCarryOn && run.pendingSkip?.stepId === step.id
      ? {
          question: DEPLOYMENT_CARRY_ON_QUESTION,
          error: run.pendingSkip.error,
          next: run.pendingSkip.next
            ? DEPLOYMENT_CARRY_ON_NEXT(run.pendingSkip.next)
            : DEPLOYMENT_CARRY_ON_LAST,
        }
      : undefined
  return {
    stepId: step.id,
    reason,
    environment,
    ...(signIn ? { signIn } : {}),
    canCarryOn,
    ...(ask ? { ask } : {}),
    hint: canCarryOn && next ? DEPLOYMENT_FAIL_HINT_CARRY(next) : DEPLOYMENT_FAIL_HINT_RETRY,
  }
}

function runDuration(run: DeploymentRun, now: number): string | undefined {
  const end = isDeploymentRunActive(run.status) ? now : run.updatedAt
  return deploymentDuration(end - run.createdAt)
}

function countedDone(state: DeploymentStepState): boolean {
  return state === 'done' || state === 'skipped' || state === 'carried'
}

/** A sign-in a run asks for ahead of its deploy check, as its panel shows it. Pure. */
export function deploymentRunSignInView(
  run: Pick<DeploymentRun, 'signIn' | 'recipe'>,
  now: number,
): DeploymentRunSignInView | undefined {
  const ask = run.signIn
  if (!ask || ask.kind !== 'ending-soon') return undefined
  const name = deploymentProviderName(ask.provider)
  const title =
    ask.endsAt === undefined
      ? DEPLOYMENT_SIGN_IN_MISSING(name)
      : ask.endsAt <= now
        ? DEPLOYMENT_SIGN_IN_ENDED(name)
        : DEPLOYMENT_SIGN_IN_ENDING(name)
  const region = deploymentSignInRegion([run.recipe])
  return {
    provider: ask.provider,
    kind: ask.kind,
    title,
    line:
      ask.endsAt !== undefined && ask.endsAt > now
        ? `${DEPLOYMENT_SIGN_IN_ENDS_AT(clockOf(new Date(ask.endsAt).toISOString()))} ${ask.reason}`
        : ask.reason,
    ...(region ? { region } : {}),
  }
}

/** The region the first deploy check of these recipes works in, if one names it. Pure. */
export function deploymentSignInRegion(
  recipes: ReadonlyArray<Pick<DeploymentRecipe, 'steps'> | null | undefined>,
): string | undefined {
  for (const recipe of recipes) {
    const step = recipe?.steps.find((s) => s.kind === 'wait-deploy' && s.region)
    if (step?.region) return step.region
  }
  return undefined
}

/** A start waiting for a sign-in, as the start form shows it. Pure. */
export function deploymentStartSignInView(
  need: DeploymentSignInNeed,
  region: string | undefined,
): DeploymentStartSignInView {
  return {
    provider: need.provider,
    title: DEPLOYMENT_SIGN_IN_TO_START(deploymentProviderName(need.provider)),
    line: need.reason,
    note: DEPLOYMENT_SIGN_IN_GOES_ON,
    ...(region ? { region } : {}),
  }
}

/**
 * Whether the person's sign-in now lets a start that asked for one go: a
 * connection to the provider whose sign-in lasts until the start needs it. Pure.
 */
export function deploymentSignInMet(
  connections: readonly Pick<ProviderSignInConnection, 'provider' | 'signInEndsAt'>[],
  need: Pick<DeploymentSignInNeed, 'provider' | 'neededUntil'>,
): boolean {
  return connections.some((connection) => {
    if (connection.provider !== need.provider) return false
    const ends = Date.parse(connection.signInEndsAt ?? '')
    return Number.isFinite(ends) && ends >= need.neededUntil
  })
}

/** What names a run's sign-in ask, so the same ask is told once. Pure. */
export function deploymentSignInAskKey(run: Pick<DeploymentRun, 'signIn'>): string | undefined {
  const ask = run.signIn
  return ask ? `${ask.provider}:${ask.kind}:${ask.endsAt ?? ''}` : undefined
}

/**
 * A run heard from the backend, against the asks already told: the OS
 * notification to post when it brings a sign-in ask not told for it yet, and
 * the marks to look against next. A run whose ask is gone is unmarked, so a
 * later ask is told again. Pure.
 */
export function deploymentSignInNews(
  run: Pick<DeploymentRun, 'id' | 'title' | 'signIn'>,
  marks: ReadonlyMap<string, string>,
): { notification?: DeploymentSignInNotification; marks: ReadonlyMap<string, string> } {
  const key = deploymentSignInAskKey(run)
  const told = marks.get(run.id)
  if (key === told) return { marks }
  const next = new Map(marks)
  if (key === undefined) {
    next.delete(run.id)
    return { marks: next }
  }
  next.set(run.id, key)
  const name = deploymentProviderName(run.signIn!.provider)
  return {
    marks: next,
    notification: {
      title: DEPLOYMENT_SIGN_IN_NOTIFICATION_TITLE(name),
      tag: `${DEPLOYMENT_SIGN_IN_NOTIFICATION_TAG}:${run.id}`,
      body: run.title,
    },
  }
}

/** The sign-in a start's refusal names, when it is one. Pure. */
export function deploymentRefusalSignIn(value: unknown): DeploymentSignInNeed | undefined {
  if (!value || typeof value !== 'object') return undefined
  const need = value as Partial<DeploymentSignInNeed>
  return typeof need.provider === 'string' &&
    typeof need.reason === 'string' &&
    typeof need.neededUntil === 'number'
    ? (value as DeploymentSignInNeed)
    : undefined
}

/** Whether a run can be started again: it stopped or failed. Pure. */
export function canRestartDeploymentRun(run: Pick<DeploymentRun, 'status' | 'id'>): boolean {
  return (run.status === 'stopped' || run.status === 'failed') && !isStartingDeploymentRun(run)
}

/**
 * The optional steps a start again turns off: the ones picked, else the ones
 * the run it starts again skipped — only those the recipe still has as optional. Pure.
 */
export function deploymentRestartSkips(
  run: Pick<DeploymentRun, 'skippedStepIds'>,
  recipe: DeploymentRecipe | null | undefined,
  picked: readonly string[] | undefined,
): string[] {
  return deploymentValidSkips(recipe, picked ?? run.skippedStepIds)
}

/** Start again of a stopped or failed run, with its optional steps as picked; none for any other run. Pure. */
export function deploymentRestartView(
  run: DeploymentRun,
  recipe: DeploymentRecipe | null | undefined,
  picked: readonly string[] | undefined,
  input: { busy: boolean; now: number },
): DeploymentRestartView | undefined {
  if (!canRestartDeploymentRun(run)) return undefined
  const skips = deploymentRestartSkips(run, recipe, picked)
  const steps = recipe ? deploymentStepRows(recipe.steps, { skips, now: input.now }) : []
  const runCount = steps.filter((s) => s.state !== 'skipped').length
  return {
    projectId: run.projectId,
    runId: run.id,
    ...(run.groupRunId ? { groupRunId: run.groupRunId } : {}),
    optionalSteps: steps.filter((s) => s.optional),
    runCount,
    label: DEPLOYMENT_START_AGAIN,
    canStart: !input.busy && runCount > 0,
  }
}

/**
 * The text a fixer's transcript shows on its step: its last few messages'
 * words, oldest first. Pure.
 */
export function deploymentFixerText(
  messages: ReadonlyArray<{ role?: string; content?: unknown }> | undefined,
  limit: number,
): string {
  const words = (content: unknown): string => {
    if (typeof content === 'string') return content.trim()
    if (!Array.isArray(content)) return ''
    return content
      .map((part) =>
        part && typeof part === 'object' && typeof (part as { text?: unknown }).text === 'string'
          ? (part as { text: string }).text
          : '',
      )
      .join('\n')
      .trim()
  }
  return (messages ?? [])
    .filter((m) => m.role === 'assistant')
    .map((m) => words(m.content))
    .filter(Boolean)
    .slice(-limit)
    .join('\n\n')
}

/** Everything a run's panel shows. Pure. */
/** The version a bump-version step asks for, while it asks. Pure. */
export function deploymentVersionAskView(
  run: Pick<DeploymentRun, 'pendingVersion' | 'status'>,
): DeploymentVersionAskView | undefined {
  const pending = run.pendingVersion
  if (!pending || run.status !== 'awaiting-confirmation') return undefined
  return {
    stepId: pending.stepId,
    question: DEPLOYMENT_VERSION_QUESTION,
    targets: pending.targets.map((t) => ({
      label: t.label,
      current: t.version,
      proposed: t.next,
      build: DEPLOYMENT_VERSION_BUILD(t.build, t.nextBuild),
    })),
    stop: DEPLOYMENT_VERSION_STOP,
  }
}

/**
 * The answer the versions typed make, each target's offered version where
 * none was typed: the buttons' words, and the versions a bump sends once
 * every one is numbers with dots greater than the current one. Pure.
 */
export function deploymentVersionAnswer(
  ask: DeploymentVersionAskView,
  typed: Readonly<Record<string, string>>,
): DeploymentVersionAnswerView {
  const picked = ask.targets.map((t) => ({
    label: t.label,
    version: (typed[t.label] ?? t.proposed).trim(),
  }))
  const problems: Record<string, string> = {}
  for (const [i, pick] of picked.entries()) {
    const problem = deploymentVersionProblem(pick.version, ask.targets[i]!.current)
    if (problem) problems[pick.label] = problem
  }
  return {
    bump: DEPLOYMENT_VERSION_BUMP(picked.map((p) => p.version)),
    keep: DEPLOYMENT_VERSION_KEEP(ask.targets.map((t) => t.current)),
    problems,
    ...(Object.keys(problems).length === 0 ? { versions: picked } : {}),
  }
}

export function deploymentRunView(
  run: DeploymentRunRecord,
  now: number,
  titles?: Readonly<Record<string, string>>,
): DeploymentRunView {
  const failedOutside =
    run.status === 'failed' &&
    !!run.steps[run.recipe.steps[run.cursor]?.id ?? '']?.attempts.at(-1)?.environment
  const status = failedOutside
    ? DEPLOYMENT_RUN_STATUS_VIEW['awaiting-confirmation']
    : DEPLOYMENT_RUN_STATUS_VIEW[run.status]
  const steps = deploymentStepRows(run.recipe.steps, { run, now, ...(titles ? { titles } : {}) })
  const signIn = deploymentRunSignInView(run, now)
  const at = run.recipe.steps[run.cursor]
  const confirm = deploymentConfirmView(run, titles)
  const versionAsk = deploymentVersionAskView(run)
  const failure = deploymentFailureView(run)
  const duration = runDuration(run, now)
  const active = isDeploymentRunActive(run.status)
  return {
    id: run.id,
    projectId: run.projectId,
    title: run.title,
    statusLabel: status.label,
    tone: status.tone,
    started: deploymentWhen(now, run.createdAt),
    ...(duration ? { duration } : {}),
    doneCount: steps.filter((s) => countedDone(s.state)).length,
    total: steps.length,
    progress: run.status === 'succeeded' ? DEPLOYMENT_ALL_DONE : at ? deploymentStepTitle(at) : '',
    active,
    needsYou: isDeploymentNeedsYou(run),
    canStop: active || run.status === 'failed',
    steps,
    ...(confirm ? { confirm } : {}),
    ...(versionAsk ? { versionAsk } : {}),
    ...(failure ? { failure } : {}),
    ...(run.status === 'stopped' && at
      ? { stoppedAt: DEPLOYMENT_STOPPED_AT(deploymentStepTitle(at)) }
      : {}),
    ...(at && run.status !== 'succeeded' ? { currentStepId: at.id } : {}),
    ...(signIn ? { signIn } : {}),
  }
}

/**
 * The steps a folded list shows: the one before the current step, it, and the
 * next; with how many are hidden above and below. Everything when unfolded or
 * when no step is current. Pure.
 */
export function foldDeploymentSteps(
  rows: readonly DeploymentStepRowView[],
  currentStepId: string | undefined,
  unfolded: boolean,
): { rows: DeploymentStepRowView[]; earlier: number; later: number } {
  const at = rows.findIndex((r) => r.id === currentStepId)
  if (unfolded || at < 0) return { rows: [...rows], earlier: 0, later: 0 }
  const from = Math.max(0, at - DEPLOYMENT_FOLD_AROUND)
  const to = Math.min(rows.length, at + DEPLOYMENT_FOLD_AROUND + 1)
  return { rows: rows.slice(from, to), earlier: from, later: rows.length - to }
}

/**
 * The start form: the recipe's rows with the skips picked, the version and dry
 * run when it publishes, and whether Start is on. Pure.
 */
export function deploymentRecipeView(
  recipe: DeploymentRecipe | null | undefined,
  skips: readonly string[],
  input: {
    active: boolean
    now: number
    release?: { pick: DeploymentReleasePick; from?: string }
  },
): DeploymentRecipeView {
  const steps = recipe ? deploymentStepRows(recipe.steps, { skips, now: input.now }) : []
  const runCount = steps.filter((s) => s.state !== 'skipped').length
  const release = input.release
    ? deploymentReleaseStartView(recipe, input.release.pick, skips, input.release.from)
    : undefined
  const blocked =
    steps.length === 0
      ? DEPLOYMENT_NO_RECIPE_BLOCK
      : input.active
        ? DEPLOYMENT_ONE_AT_A_TIME
        : undefined
  return {
    steps,
    stepCount: steps.length,
    runCount,
    startLabel: release?.dryRun ? DEPLOYMENT_START_DRY_RUN(runCount) : DEPLOYMENT_START(runCount),
    canStart: blocked === undefined && runCount > 0 && !release?.problem,
    ...(blocked ? { blocked } : {}),
    ...(release ? { release } : {}),
  }
}

/** The optional steps a person turned off that the recipe still has as optional. Pure. */
export function deploymentValidSkips(
  recipe: DeploymentRecipe | null | undefined,
  skips: readonly string[],
): string[] {
  const optional = new Set((recipe?.steps ?? []).filter((s) => s.optional).map((s) => s.id))
  return skips.filter((id) => optional.has(id))
}

/** Turn an optional step off for the next start, or back on. Pure. */
export function toggleDeploymentSkip(skips: readonly string[], stepId: string): string[] {
  return skips.includes(stepId) ? skips.filter((id) => id !== stepId) : [...skips, stepId]
}

function runSummary(run: DeploymentRun): string {
  const at = run.recipe.steps[run.cursor]
  const total = run.recipe.steps.length
  const skipped = run.recipe.steps.filter((s) => run.steps[s.id]?.status === 'skipped')
  if (run.status === 'succeeded') {
    const base = `${total} step${total === 1 ? '' : 's'}`
    return skipped.length > 0
      ? `${base} · ${skipped.map((s) => deploymentStepTitle(s)).join(', ')} skipped`
      : base
  }
  if (!at) return ''
  if (run.status === 'failed') return `Failed at ${deploymentStepTitle(at)}`
  if (run.status === 'stopped') return `Stopped at ${deploymentStepTitle(at)}`
  return deploymentStepTitle(at)
}

/** A project's past deployments as rows, newest first. Pure. */
export function deploymentPastRows(
  runs: readonly DeploymentRun[],
  now: number,
): DeploymentPastRowView[] {
  return sortDeploymentRuns(runs).map((run) => {
    const status = DEPLOYMENT_RUN_STATUS_VIEW[run.status]
    const duration = runDuration(run, now)
    return {
      id: run.id,
      when: deploymentWhen(now, run.createdAt),
      summary: runSummary(run),
      ...(duration ? { duration } : {}),
      statusLabel: status.label,
      tone: status.tone,
    }
  })
}

const RUN_RESULT_STATE: Record<DeploymentRun['status'], DeploymentStepState> = {
  running: 'running',
  'awaiting-confirmation': 'needs',
  failed: 'failed',
  succeeded: 'done',
  stopped: 'stopped',
}

/** The worst of a group's runs: what its row's badge says. */
const GROUP_STATUS_ORDER: readonly DeploymentRun['status'][] = [
  'failed',
  'awaiting-confirmation',
  'running',
  'stopped',
  'succeeded',
]

/** A group's past deployments as rows, each with every project's result. Pure. */
export function deploymentGroupPastRows(
  groupRuns: readonly DeploymentGroupRunRecord[],
  runs: Readonly<Record<string, DeploymentRun>>,
  titles: Readonly<Record<string, string>>,
  now: number,
): DeploymentPastRowView[] {
  return [...groupRuns]
    .sort((a, b) => b.createdAt - a.createdAt)
    .map((group) => {
      const members = group.runIds.flatMap((id) => (runs[id] ? [runs[id]] : []))
      const worst =
        GROUP_STATUS_ORDER.find((s) => members.some((r) => r.status === s)) ?? 'succeeded'
      const status = DEPLOYMENT_RUN_STATUS_VIEW[worst]
      const end = members.some((r) => isDeploymentRunActive(r.status))
        ? now
        : Math.max(group.createdAt, ...members.map((r) => r.updatedAt))
      const duration = deploymentDuration(end - group.createdAt)
      return {
        id: group.id,
        when: deploymentWhen(now, group.createdAt),
        summary: '',
        ...(duration ? { duration } : {}),
        statusLabel: status.label,
        tone: status.tone,
        perProject: members.map((r) => ({
          projectId: r.projectId,
          title: titles[r.projectId] ?? r.projectId,
          state: RUN_RESULT_STATE[r.status],
        })),
      }
    })
}

/** Runs newest first. Pure. */
export function sortDeploymentRuns<R extends Pick<DeploymentRun, 'createdAt'>>(
  runs: readonly R[],
): R[] {
  return [...runs].sort((a, b) => b.createdAt - a.createdAt)
}

/** How many of the given runs wait on the person, counting each project's newest only. Pure. */
export function deploymentNeedsYouCount(runs: readonly DeploymentRun[]): number {
  const newest = new Map<string, DeploymentRun>()
  for (const run of sortDeploymentRuns(runs))
    if (!newest.has(run.projectId)) newest.set(run.projectId, run)
  return [...newest.values()].filter(isDeploymentNeedsYou).length
}

/** The runs with one put in, unless what is held is newer. Pure. */
export function upsertDeploymentRun<R extends DeploymentRun>(
  runs: Readonly<Record<string, R>>,
  run: R,
): Readonly<Record<string, R>> {
  const held = runs[run.id]
  if (held && held.updatedAt > run.updatedAt) return runs
  return { ...runs, [run.id]: run }
}

export function deploymentLogKey(runId: string, stepId: string, attempt: number): string {
  return `${runId}:${stepId}:${attempt}`
}

/** The UTF-8 size of text, as the log's byte offsets count it. Pure. */
export function utf8ByteLength(text: string): number {
  let bytes = 0
  for (const char of text) {
    const code = char.codePointAt(0) ?? 0
    bytes += code < 0x80 ? 1 : code < 0x800 ? 2 : code < 0x10000 ? 3 : 4
  }
  return bytes
}

/**
 * A step's output with one streamed chunk added: appended where it follows on,
 * the same output back when it was already read, and `gap` when output is
 * missing between the two — read the log again. Pure.
 */
export function appendDeploymentOutput(
  log: DeploymentLogState,
  event: Pick<DeploymentOutputEvent, 'offset' | 'chunk'>,
): DeploymentLogState | 'gap' {
  const bytes = utf8ByteLength(event.chunk)
  if (event.offset === log.size) return { text: log.text + event.chunk, size: log.size + bytes }
  if (event.offset + bytes <= log.size) return log
  return 'gap'
}

function withoutPendingSkip(run: DeploymentRun): DeploymentRun {
  const { pendingSkip: _gone, ...rest } = run
  return rest
}

function withStep(
  run: DeploymentRun,
  stepId: string,
  status: DeploymentRun['steps'][string]['status'],
): DeploymentRun['steps'] {
  const state = run.steps[stepId]
  return state ? { ...run.steps, [stepId]: { ...state, status } } : run.steps
}

/**
 * A run as it will be once a decision goes through, to show at once: the same
 * run back when the decision no longer fits it. Pure.
 */
export function applyDeploymentAction<R extends DeploymentRun>(
  run: R,
  action: DeploymentAction,
  now: number,
): R {
  if (action.runId !== run.id) return run
  const step = run.recipe.steps[run.cursor]
  switch (action.kind) {
    case 'confirm': {
      if (run.pendingConfirmation?.stepId !== action.stepId) return run
      const { pendingConfirmation: _gone, ...rest } = run
      return { ...rest, status: 'running', steps: withStep(run, action.stepId, 'running') } as R
    }
    case 'retry':
      if (run.status !== 'failed' || step?.id !== action.stepId) return run
      return {
        ...withoutPendingSkip(run),
        status: 'running',
        steps: withStep(run, action.stepId, 'running'),
      } as R
    case 'ask-carry-on': {
      if (run.status !== 'failed' || step?.id !== action.stepId || !isDeploymentCarryOnStep(step))
        return run
      const next = nextStepTitle(run)
      return {
        ...run,
        pendingSkip: {
          stepId: step.id,
          error: run.steps[step.id]?.attempts.at(-1)?.error ?? DEPLOYMENT_FAILED_FALLBACK,
          ...(next ? { next } : {}),
          askedAt: now,
        },
      }
    }
    case 'carry-on':
      if (run.pendingSkip?.stepId !== action.stepId || step?.id !== action.stepId) return run
      return {
        ...withoutPendingSkip(run),
        status: 'running',
        cursor: run.cursor + 1,
        steps: withStep(run, action.stepId, 'skipped'),
      } as R
    case 'answer-version': {
      if (run.pendingVersion?.stepId !== action.stepId) return run
      const { pendingVersion: _asked, ...rest } = run
      return {
        ...rest,
        status: 'running',
        ...(action.bump ? {} : { cursor: run.cursor + 1 }),
        steps: withStep(run, action.stepId, action.bump ? 'running' : 'passed'),
      } as R
    }
    case 'stop': {
      if (!isDeploymentRunActive(run.status) && run.status !== 'failed') return run
      const { pendingConfirmation: _c, pendingSkip: _s, pendingVersion: _v, ...rest } = run
      const state = step ? run.steps[step.id] : undefined
      const stopping = state && (state.status === 'running' || state.status === 'waiting')
      return {
        ...rest,
        status: 'stopped',
        steps: stopping && step ? withStep(run, step.id, 'failed') : run.steps,
      } as R
    }
  }
}

/** A start shown before the backend answers: the recipe at its first step. Pure. */
export function startingDeploymentRun(input: {
  projectId: string
  title: string
  recipe: DeploymentRecipe
  skipStepIds: readonly string[]
  now: number
  seq: number
  groupRunId?: string
}): DeploymentRunRecord {
  const skipped = new Set(input.skipStepIds)
  const cursor = Math.max(
    0,
    input.recipe.steps.findIndex((s) => !skipped.has(s.id)),
  )
  return {
    id: `${DEPLOYMENT_STARTING_ID_PREFIX}${input.projectId}-${input.seq}`,
    projectId: input.projectId,
    ...(input.groupRunId ? { groupRunId: input.groupRunId } : {}),
    title: input.title,
    recipe: input.recipe,
    skippedStepIds: [...skipped],
    status: 'running',
    cursor,
    steps: Object.fromEntries(
      input.recipe.steps.map((s, i) => [
        s.id,
        {
          status: skipped.has(s.id) ? 'skipped' : i === cursor ? 'running' : 'pending',
          attempts: [],
        },
      ]),
    ),
    decisions: [],
    createdAt: input.now,
    updatedAt: input.now,
  }
}

export function isStartingDeploymentRun(run: Pick<DeploymentRun, 'id'>): boolean {
  return run.id.startsWith(DEPLOYMENT_STARTING_ID_PREFIX)
}

/** A refusal's problems one by one: the backend joins them into one sentence after another. Pure. */
export function splitDeploymentProblems(error: string): string[] {
  const parts = error.split(/\.\s+(?=[A-Z])/)
  return parts.map((p, i) => (i < parts.length - 1 ? `${p}.` : p).trim()).filter(Boolean)
}

/** Problems sorted to the step each names, the rest kept for the whole recipe. Pure. */
export function deploymentProblemsByStep(problems: readonly string[]): {
  recipe: string[]
  steps: Record<string, string[]>
} {
  const recipe: string[] = []
  const steps: Record<string, string[]> = {}
  for (const problem of problems) {
    const id = /^Step "([^"]+)"/.exec(problem)?.[1]
    if (id) (steps[id] ??= []).push(problem)
    else recipe.push(problem)
  }
  return { recipe, steps }
}

/** Why the steps as typed cannot be saved, checked as the backend checks them. Pure. */
export function deploymentDraftProblems(steps: readonly DeploymentStep[]): string[] {
  return deploymentRecipeProblems({ version: 1, steps, updatedAt: 0 })
}

function freeStepId(steps: readonly DeploymentStep[], kind: DeploymentStepKind): string {
  const ids = new Set(steps.map((s) => s.id))
  for (let n = 1; ; n++) {
    const id = `${kind}-${n}`
    if (!ids.has(id)) return id
  }
}

/** A new step at the end of the recipe, its id free. Pure. */
export function addDeploymentStep(steps: readonly DeploymentStep[]): DeploymentStep[] {
  const kind = DEPLOYMENT_NEW_STEP_KIND
  return [...steps, { id: freeStepId(steps, kind), kind, command: '' }]
}

export function removeDeploymentStep(
  steps: readonly DeploymentStep[],
  index: number,
): DeploymentStep[] {
  return steps.filter((_, i) => i !== index)
}

/** A step moved up (`-1`) or down (`1`); the same steps at an end. Pure. */
export function moveDeploymentStep(
  steps: readonly DeploymentStep[],
  index: number,
  by: -1 | 1,
): DeploymentStep[] {
  const to = index + by
  if (index < 0 || index >= steps.length || to < 0 || to >= steps.length) return [...steps]
  const next = [...steps]
  const [step] = next.splice(index, 1)
  next.splice(to, 0, step!)
  return next
}

/** A step changed to another kind, keeping only the fields and flags the kind takes. Pure. */
export function changeDeploymentStepKind(
  step: DeploymentStep,
  kind: DeploymentStepKind,
): DeploymentStep {
  const kept: DeploymentStep = { id: step.id, kind, ...(step.label ? { label: step.label } : {}) }
  if (step.optional) kept.optional = true
  if (step.fixWithAgent && DEPLOYMENT_KIND_TAKES_FIX.includes(kind)) kept.fixWithAgent = true
  if (step.confirm && DEPLOYMENT_KIND_TAKES_CONFIRM.includes(kind)) kept.confirm = true
  if (kind === 'wait-deploy') kept.service = DEPLOYMENT_DEFAULT_DEPLOY_SERVICE
  if (step.needsRunning && DEPLOYMENT_KIND_TAKES_NEEDS_RUNNING.includes(kind))
    kept.needsRunning = step.needsRunning
  for (const key of DEPLOYMENT_KIND_FIELDS[kind]) {
    const value = step[key]
    if (value !== undefined) (kept as unknown as Record<string, unknown>)[key] = value
  }
  return kept
}

/** A field as typed: empty text leaves it out, a time limit is a number. Pure. */
export function setDeploymentStepField(
  step: DeploymentStep,
  key: DeploymentStepFieldKey | 'label',
  value: string,
): DeploymentStep {
  const { [key]: _old, ...rest } = step
  if (value.trim() === '' && key !== 'command') return rest as DeploymentStep
  if (key === 'timeoutMinutes') {
    const minutes = Number(value)
    return { ...rest, timeoutMinutes: Number.isFinite(minutes) ? minutes : 0 } as DeploymentStep
  }
  return { ...rest, [key]: value } as DeploymentStep
}

/** A command step with one more project it needs running, to be picked. Pure. */
export function addDeploymentNeed(step: DeploymentStep): DeploymentStep {
  return { ...step, needsRunning: [...(step.needsRunning ?? []), { projectId: '', url: '' }] }
}

/** One project a step needs running changed as typed or picked. Pure. */
export function setDeploymentNeed(
  step: DeploymentStep,
  index: number,
  field: 'projectId' | 'url',
  value: string,
): DeploymentStep {
  const needs = step.needsRunning ?? []
  if (index < 0 || index >= needs.length) return step
  return {
    ...step,
    needsRunning: needs.map((need, i) => (i === index ? { ...need, [field]: value } : need)),
  }
}

/** A project a step needs running taken out; the field goes once none is left. Pure. */
export function removeDeploymentNeed(step: DeploymentStep, index: number): DeploymentStep {
  const needs = (step.needsRunning ?? []).filter((_, i) => i !== index)
  const { needsRunning: _old, ...rest } = step
  return needs.length > 0 ? { ...rest, needsRunning: needs } : rest
}

export type DeploymentStepFlag = 'optional' | 'fixWithAgent' | 'confirm'

/** A flag turned on (set to true) or off (left out). Pure. */
export function setDeploymentStepFlag(
  step: DeploymentStep,
  flag: DeploymentStepFlag,
  on: boolean,
): DeploymentStep {
  const { [flag]: _old, ...rest } = step
  return on ? { ...rest, [flag]: true } : (rest as DeploymentStep)
}

function fieldPlaceholder(kind: DeploymentStepKind, key: DeploymentStepFieldKey): string {
  if (key !== 'timeoutMinutes') return DEPLOYMENT_FIELD_COPY[key].placeholder
  if (kind === 'wait-deploy') return String(DEPLOYMENT_DEPLOY_DEFAULT_TIMEOUT_MINUTES)
  if (kind === 'wait-ci') return String(DEPLOYMENT_CI_DEFAULT_TIMEOUT_MINUTES)
  return String(DEPLOYMENT_COMMAND_DEFAULT_TIMEOUT_MINUTES)
}

/** The editor's rows: each step's kind, fields and flags, and the problems that name it. Pure. */
export function deploymentStepEditorViews(
  steps: readonly DeploymentStep[],
  problems: Readonly<Record<string, readonly string[]>>,
): DeploymentStepEditorView[] {
  return steps.map((step, index) => ({
    id: step.id,
    number: index + 1,
    kind: step.kind,
    label: step.label ?? '',
    fields: DEPLOYMENT_KIND_FIELDS[step.kind].map((key) => ({
      key,
      label: DEPLOYMENT_FIELD_COPY[key].label,
      value: step[key] === undefined ? '' : String(step[key]),
      placeholder: fieldPlaceholder(step.kind, key),
      mono: DEPLOYMENT_FIELD_COPY[key].mono,
    })),
    optional: step.optional === true,
    fixWithAgent: step.fixWithAgent === true,
    confirm: step.confirm === true,
    takesFixWithAgent: DEPLOYMENT_KIND_TAKES_FIX.includes(step.kind),
    takesConfirm: DEPLOYMENT_KIND_TAKES_CONFIRM.includes(step.kind),
    takesNeedsRunning: DEPLOYMENT_KIND_TAKES_NEEDS_RUNNING.includes(step.kind),
    needsRunning: (step.needsRunning ?? []).map((need) => ({ ...need })),
    problems: [...(problems[step.id] ?? [])],
  }))
}

/** What opens under a step of a run when pressed. Pure. */
export function deploymentStepBody(
  run: Pick<DeploymentRunView, 'confirm' | 'versionAsk' | 'failure' | 'stoppedAt'>,
  row: Pick<
    DeploymentStepRowView,
    'id' | 'state' | 'attempt' | 'heldForSignIn' | 'fixing' | 'starting'
  >,
): DeploymentStepBodyKind {
  if (run.confirm?.stepId === row.id) return 'confirm'
  if (run.versionAsk?.stepId === row.id) return 'version'
  if (run.failure?.stepId === row.id) return run.failure.ask ? 'carry-on-ask' : 'failure'
  if (row.heldForSignIn) return 'sign-in'
  if (row.starting) return 'starting'
  if (row.fixing) return 'fixing'
  if (row.state === 'stopped' && run.stoppedAt) return 'stopped'
  if (row.state === 'queued') return 'queued'
  if (row.state === 'skipped') return 'skipped'
  if (row.state === 'carried') return 'carried'
  return row.attempt === 0 ? 'confirmed' : 'output'
}

/** Whether a step is still writing its output: the steps whose output is followed as it comes. */
export function deploymentStepIsLive(row: Pick<DeploymentStepRowView, 'state'>): boolean {
  return row.state === 'running' || row.state === 'checks'
}
