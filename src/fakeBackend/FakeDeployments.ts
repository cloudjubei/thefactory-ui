import type { DeploymentPackageVersion } from '../headless/utils/deploymentTypes'
import type {
  DeploymentGroupRun,
  DeploymentRecipe,
  DeploymentRun,
  DeploymentSignInNeed,
  DeploymentStep,
  DeploymentStepAttempt,
} from 'thefactory-tools/types'
import {
  FAKE_AMPLIFY_JOB_ID,
  FAKE_AMPLIFY_RELEASE_STEPS,
  FAKE_AMPLIFY_URL,
  FAKE_AWS_SIGN_IN_ERROR,
  FAKE_DEPLOY_AT,
  FAKE_DEPLOY_SHA,
  FAKE_NPM_DEPENDENTS,
  FAKE_NPM_FILES,
  FAKE_NPM_FROM,
  FAKE_NPM_PACKAGE,
  FAKE_ONE_COMMAND_STEPS,
  FAKE_PENDING_COMMITS,
  FAKE_RELEASE_NO_TESTS_STEPS,
  FAKE_RELEASE_STEPS,
  FAKE_SLACK_DEPLOY_LINE,
  FAKE_SLACK_PERMALINK,
  FAKE_STEP_OUTPUT,
  fakeAttempt,
  fakeEndedRun,
  fakeRecipe,
  FAKE_BUILD_NOW,
  FAKE_VERSION_NOW,
} from './fixtures/deployments'
import { FAKE_GROUP_ID, MEMBERS } from './fixtures/projects'
import {
  fakeNextVersion,
  fakeNpmPackageUrl,
  fakeReleaseProblem,
  fakeReleaseTag,
} from './fakeDeploymentReleaseUtils'

const MIN = 60_000
const DAY = 24 * 60 * MIN

type Refuse = (status: 400 | 404 | 409, message: string, extra?: Record<string, unknown>) => never

/** What the fake reads of the person's AWS sign-in, and its clock. */
export interface FakeDeploymentsOptions {
  /** When the AWS sign-in ends; none while signed out. */
  awsSignInEndsAt?: () => string | undefined
  now?: () => number
}

/** What a deploy check without an AWS sign-in says while it holds, as the real driver says it. */
export const FAKE_AWS_SIGN_IN_NEEDED = 'Sign in to AWS to check this deploy.'

/** What a start whose deploy check needs an AWS sign-in first says. */
export const FAKE_AWS_SIGN_IN_TO_START =
  'Sign in to AWS to start: this deployment checks its deploy there.'

/** How long the fake asks a start's AWS sign-in to last: the default deploy check's time limit. */
export const FAKE_SIGN_IN_BOUND_MS = 45 * MIN

/** The failure outside the code the fake's environment step reports. */
export const FAKE_ENVIRONMENT_REASON = 'nothing answers at 127.0.0.1:3000 (compass-be)'

type NotStarted = { projectId: string; reason: string }
type GroupRun = DeploymentGroupRun & { notStarted?: NotStarted[] }

/** Each kind's fields, as the real backend checks them (the few a person trips on). */
const NEEDS: Record<DeploymentStep['kind'], Array<keyof DeploymentStep>> = {
  checkout: ['branch'],
  command: ['command'],
  commit: ['message'],
  push: ['branch'],
  'wait-ci': ['branch'],
  'wait-deploy': ['service', 'app', 'branch'],
  merge: ['from', 'branch'],
  'publish-npm': [],
  'bump-dependents': ['branch'],
  'bump-version': ['branch'],
}

function fakeVersionAbove(version: string, current: string): boolean {
  const a = version.split('.').map(Number)
  const b = current.split('.').map(Number)
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const diff = (a[i] ?? 0) - (b[i] ?? 0)
    if (diff !== 0) return diff > 0
  }
  return false
}

function fakeNextPatch(version: string): string {
  const parts = version.split('.').map(Number)
  while (parts.length < 3) parts.push(0)
  parts[parts.length - 1]! += 1
  return parts.join('.')
}

const waits = (step: DeploymentStep) => step.kind === 'wait-ci' || step.kind === 'wait-deploy'

/** Why steps cannot run, worded as the real backend words it. */
export function fakeRecipeProblems(steps: readonly DeploymentStep[]): string[] {
  if (steps.length === 0) return ['A deployment recipe needs at least one step.']
  const problems: string[] = []
  let checkedOut = false
  let published = false
  const placed = new Set<string>()
  for (const step of steps) {
    const at = `Step "${step.id}"`
    for (const key of NEEDS[step.kind]) {
      const value = step[key]
      if (typeof value !== 'string' || !value.trim())
        problems.push(`${at}: a ${step.kind} step needs "${key}".`)
    }
    const absolute = step.kind === 'command' && step.folder?.startsWith('/')
    if (step.kind !== 'checkout' && !waits(step) && !absolute && !checkedOut) {
      problems.push(`${at}: needs a checkout step before it.`)
    }
    if (step.kind === 'checkout') checkedOut = true
    if (step.kind === 'publish-npm') published = true
    if (step.kind === 'bump-dependents' && !published)
      problems.push(`${at}: needs a publish-npm step before it, whose version it moves to.`)
    if (step.needsRunning !== undefined) {
      if (step.kind !== 'command')
        problems.push(`${at}: a ${step.kind} step does not take "needsRunning".`)
      else if (step.needsRunning.length === 0)
        problems.push(`${at}: "needsRunning" must list at least one project and its url.`)
      for (const need of step.needsRunning) {
        if (!need.projectId?.trim())
          problems.push(
            `${at}: each of "needsRunning" names a project (projectId) and its url, nothing else.`,
          )
        else if (!/^https?:\/\/[^\s/]+(\/\S*)?$/.test(need.url ?? ''))
          problems.push(`${at}: "${need.url}" is not an http or https url.`)
      }
    }
    if (
      (step.kind === 'push' || step.kind === 'merge' || step.kind === 'bump-version') &&
      step.branch
    )
      placed.add(step.branch)
    if (waits(step) && step.branch && !placed.has(step.branch)) {
      problems.push(
        `${at}: waits on ${step.branch}, but no push or merge before it puts anything there.`,
      )
    }
  }
  return problems
}

/**
 * The fake's deployments, kept as a person changes them: each project's
 * recipe and runs, walked by the same rules the real driver keeps — a run goes
 * on by itself until a step to confirm, which waits for the exact commit, or a
 * step set to fail once, which waits for Retry, Carry on (asked twice, optional
 * steps only) or Stop. A deploy step shows its Amplify job running until the
 * run is read again, then passes; a wait step with a Slack channel then shows
 * the release's message. One per route table, so each fake server starts fresh.
 */
export class FakeDeployments {
  private readonly _recipes = new Map<string, DeploymentRecipe>()
  private readonly _runs = new Map<string, DeploymentRun>()
  private readonly _groupRuns = new Map<string, GroupRun>()
  /** The step that fails on its first attempt in a new run, and why, by project. */
  private readonly _failsOnce = new Map<
    string,
    { stepId: string; error: string; environment?: string }
  >()
  private _next = 1
  private readonly _awsSignInEndsAt: () => string | undefined
  private readonly _now: () => number

  constructor(options: FakeDeploymentsOptions = {}) {
    this._awsSignInEndsAt = options.awsSignInEndsAt ?? (() => undefined)
    this._now = options.now ?? (() => FAKE_DEPLOY_AT)
    const [tools, backend, , web, local] = MEMBERS.map((m) => m.id)
    this._recipes.set(tools!, fakeRecipe(FAKE_RELEASE_STEPS))
    this._recipes.set(backend!, fakeRecipe(FAKE_RELEASE_NO_TESTS_STEPS))
    this._recipes.set(web!, fakeRecipe(FAKE_ONE_COMMAND_STEPS))
    this._recipes.set(local!, fakeRecipe(FAKE_AMPLIFY_RELEASE_STEPS))
    this._failsOnce.set(tools!, {
      stepId: 'slack-tests',
      error: '4 tests still fail after the agent’s 2 tries.',
    })
    this._failsOnce.set(backend!, {
      stepId: 'release',
      error: 'npm run release:prepare exited with code 1.',
    })
    this._failsOnce.set(web!, {
      stepId: 'deploy',
      error: `Needs you: ${FAKE_ENVIRONMENT_REASON}`,
      environment: FAKE_ENVIRONMENT_REASON,
    })
    const title = (id: string) => MEMBERS.find((m) => m.id === id)?.title ?? id
    const past: DeploymentRun[] = [
      fakeEndedRun({
        id: 'deploy-tools-1',
        projectId: tools!,
        title: title(tools!),
        steps: FAKE_RELEASE_STEPS,
        createdAt: FAKE_DEPLOY_AT - DAY,
        skipped: ['slack-tests'],
        groupRunId: 'deploy-group-1',
      }),
      fakeEndedRun({
        id: 'deploy-backend-1',
        projectId: backend!,
        title: title(backend!),
        steps: FAKE_RELEASE_NO_TESTS_STEPS,
        createdAt: FAKE_DEPLOY_AT - DAY,
        groupRunId: 'deploy-group-1',
      }),
      fakeEndedRun({
        id: 'deploy-tools-0',
        projectId: tools!,
        title: title(tools!),
        steps: FAKE_RELEASE_STEPS,
        createdAt: FAKE_DEPLOY_AT - 3 * DAY,
        endAt: 7,
        ending: 'failed',
        error: 'CI failed on staging: e2e.',
      }),
      fakeEndedRun({
        id: 'deploy-tools-00',
        projectId: tools!,
        title: title(tools!),
        steps: FAKE_RELEASE_STEPS,
        createdAt: FAKE_DEPLOY_AT - 5 * DAY,
        endAt: 8,
        ending: 'stopped',
      }),
      fakeEndedRun({
        id: 'deploy-local-sign-in',
        projectId: local!,
        title: title(local!),
        steps: FAKE_AMPLIFY_RELEASE_STEPS,
        createdAt: FAKE_DEPLOY_AT - DAY / 2,
        endAt: FAKE_AMPLIFY_RELEASE_STEPS.length - 1,
        ending: 'failed',
        error: FAKE_AWS_SIGN_IN_ERROR,
        needsSignIn: 'aws',
      }),
      fakeEndedRun({
        id: 'deploy-web-1',
        projectId: web!,
        title: title(web!),
        steps: FAKE_ONE_COMMAND_STEPS,
        createdAt: FAKE_DEPLOY_AT - 2 * DAY,
      }),
    ]
    for (const run of past) this._runs.set(run.id, run)
    this._groupRuns.set('deploy-group-1', {
      id: 'deploy-group-1',
      groupId: FAKE_GROUP_ID,
      runIds: ['deploy-tools-1', 'deploy-backend-1'],
      createdAt: FAKE_DEPLOY_AT - DAY,
    })
  }

  recipe(projectId: string): { recipe: DeploymentRecipe | null } {
    return { recipe: this._recipes.get(projectId) ?? null }
  }

  /** The package the project's publish puts out, at the version every fake publish moves from. */
  package(projectId: string): { package: DeploymentPackageVersion | null } {
    const publishes = this._recipes.get(projectId)?.steps.some((s) => s.kind === 'publish-npm')
    return {
      package: publishes
        ? { name: FAKE_NPM_PACKAGE, version: FAKE_NPM_FROM, source: 'clone' }
        : null,
    }
  }

  saveRecipe(projectId: string, steps: DeploymentStep[], refuse: Refuse): DeploymentRecipe {
    const problems = fakeRecipeProblems(steps)
    if (problems.length > 0) refuse(400, problems.join(' '))
    const recipe = { version: 1 as const, steps, updatedAt: FAKE_DEPLOY_AT }
    this._recipes.set(projectId, recipe)
    return recipe
  }

  runs(projectId: string): { runs: DeploymentRun[] } {
    for (const run of this._runs.values()) if (run.projectId === projectId) this._deployed(run)
    return {
      runs: [...this._runs.values()]
        .filter((r) => r.projectId === projectId)
        .sort((a, b) => b.createdAt - a.createdAt),
    }
  }

  run(runId: string): DeploymentRun | undefined {
    const run = this._runs.get(runId)
    if (run) this._deployed(run)
    return run
  }

  /** Show a built file in Finder: the fake answers only for a file the step recorded. */
  revealOutput(runId: string, stepId: string, path: string): { revealed: true } | undefined {
    const run = this._runs.get(runId)
    const recorded = run?.steps[stepId]?.attempts.some((a) =>
      a.outputs?.some((file) => file.path === path),
    )
    if (!recorded) return undefined
    return { revealed: true }
  }

  log(runId: string, stepId: string, attempt: number | undefined) {
    const run = this._runs.get(runId)
    const state = run?.steps[stepId]
    if (!run || !state) return undefined
    const text = state.attempts.length > 0 ? (FAKE_STEP_OUTPUT[stepId] ?? '') : ''
    return {
      attempt: attempt ?? Math.max(1, state.attempts.length),
      from: 0,
      size: text.length,
      text,
    }
  }

  /**
   * The one sign-in these starts need first, as the real driver asks it: AWS,
   * when a recipe checks a deploy and the sign-in is missing or ends within
   * the fake's bound. Null when none.
   */
  signInNeed(starts: Array<{ projectId: string; skipStepIds?: string[] }>): {
    signIn: DeploymentSignInNeed | null
  } {
    const checksDeploy = starts.some((start) => {
      const skipped = new Set(start.skipStepIds ?? [])
      return (this._recipes.get(start.projectId)?.steps ?? []).some(
        (step) => step.kind === 'wait-deploy' && !skipped.has(step.id),
      )
    })
    const neededUntil = this._now() + FAKE_SIGN_IN_BOUND_MS
    const ends = Date.parse(this._awsSignInEndsAt() ?? '')
    if (!checksDeploy || (Number.isFinite(ends) && ends >= neededUntil)) return { signIn: null }
    return {
      signIn: {
        provider: 'aws',
        reason: FAKE_AWS_SIGN_IN_TO_START,
        ...(Number.isFinite(ends) ? { endsAt: ends } : {}),
        neededUntil,
      },
    }
  }

  start(
    projectId: string,
    body: { skipStepIds?: string[]; groupRunId?: string; version?: string; dryRun?: boolean },
    refuse: Refuse,
    groupRunId?: string,
  ): DeploymentRun {
    const again = groupRunId ? undefined : body.groupRunId
    const joined = again ? this._joinable(projectId, again, refuse) : undefined
    const reason = this._whyNot(projectId)
    if (reason) refuse(409, reason)
    if (!groupRunId) {
      const { signIn } = this.signInNeed([{ projectId, ...body }])
      if (signIn) refuse(409, signIn.reason, { signIn })
    }
    const recipe = this._recipes.get(projectId)!
    const release = fakeReleaseProblem({
      recipe,
      skipStepIds: body.skipStepIds ?? [],
      ...(body.version !== undefined ? { version: body.version } : {}),
      ...(body.dryRun !== undefined ? { dryRun: body.dryRun } : {}),
    })
    if (release) refuse(400, release)
    const skipped = new Set(body.skipStepIds ?? [])
    const run: DeploymentRun = {
      id: `deploy-${this._next++}`,
      projectId,
      ...((groupRunId ?? again) ? { groupRunId: groupRunId ?? again } : {}),
      title: MEMBERS.find((m) => m.id === projectId)?.title ?? projectId,
      recipe,
      skippedStepIds: [...skipped],
      status: 'running',
      cursor: 0,
      steps: Object.fromEntries(
        recipe.steps.map((s) => [
          s.id,
          { status: skipped.has(s.id) ? ('skipped' as const) : ('pending' as const), attempts: [] },
        ]),
      ),
      decisions: [{ action: 'start', decidedBy: 'person', decidedVia: 'web', at: FAKE_DEPLOY_AT }],
      createdAt: FAKE_DEPLOY_AT + this._next * MIN,
      updatedAt: FAKE_DEPLOY_AT + this._next * MIN,
      ...(body.version !== undefined ? { version: body.version } : {}),
      ...(body.dryRun ? { dryRun: true as const } : {}),
    }
    this._walk(run)
    this._runs.set(run.id, run)
    if (joined) {
      const { group, previous } = joined
      const notStarted = (group.notStarted ?? []).filter((n) => n.projectId !== projectId)
      const { notStarted: _gone, ...rest } = group
      this._groupRuns.set(group.id, {
        ...rest,
        runIds: previous
          ? group.runIds.map((id) => (id === previous ? run.id : id))
          : [...group.runIds, run.id],
        ...(previous ? { earlierRunIds: [...(group.earlierRunIds ?? []), previous] } : {}),
        ...(notStarted.length > 0 ? { notStarted } : {}),
      })
    }
    return run
  }

  private _joinable(
    projectId: string,
    groupRunId: string,
    refuse: Refuse,
  ): { group: GroupRun; previous?: string } {
    const group = this._groupRuns.get(groupRunId)
    if (!group) return refuse(404, 'No group deployment with that id.')
    const previous = group.runIds.find((id) => this._runs.get(id)?.projectId === projectId)
    const listed = group.notStarted?.some((n) => n.projectId === projectId) === true
    if (!previous && !listed) refuse(400, `${projectId} is not part of that group deployment.`)
    const run = previous ? this._runs.get(previous) : undefined
    if (run && (run.status === 'running' || run.status === 'awaiting-confirmation')) {
      refuse(
        409,
        `${projectId} is still deploying in that group deployment — stop it first to start it again.`,
      )
    }
    return { group, ...(previous ? { previous } : {}) }
  }

  groupRuns(groupId: string): { groupRuns: GroupRun[] } {
    return {
      groupRuns: [...this._groupRuns.values()]
        .filter((g) => g.groupId === groupId)
        .sort((a, b) => b.createdAt - a.createdAt),
    }
  }

  groupRun(groupRunId: string) {
    const groupRun = this._groupRuns.get(groupRunId)
    if (!groupRun) return undefined
    return {
      groupRun,
      runs: groupRun.runIds.flatMap((id) => (this._runs.has(id) ? [this._runs.get(id)!] : [])),
    }
  }

  startGroup(
    groupId: string,
    body: { projects: Array<{ projectId: string; skipStepIds?: string[] }> },
    refuse: Refuse,
  ) {
    const notStarted = body.projects.flatMap((p) => {
      const reason = this._whyNot(p.projectId)
      return reason ? [{ projectId: p.projectId, reason }] : []
    })
    const starting = body.projects.filter(
      (p) => !notStarted.some((n) => n.projectId === p.projectId),
    )
    if (starting.length === 0)
      refuse(409, notStarted.map((n) => `${n.projectId}: ${n.reason}`).join(' '))
    const { signIn } = this.signInNeed(starting)
    if (signIn) refuse(409, signIn.reason, { signIn })
    const id = `deploy-group-${this._next++}`
    const runs = starting.map((p) => this.start(p.projectId, p, refuse, id))
    const groupRun: GroupRun = {
      id,
      groupId,
      runIds: runs.map((r) => r.id),
      createdAt: runs[0]!.createdAt,
      ...(notStarted.length > 0 ? { notStarted } : {}),
    }
    this._groupRuns.set(id, groupRun)
    return { groupRun, runs, ...(notStarted.length > 0 ? { notStarted } : {}) }
  }

  confirm(runId: string, body: { stepId: string; sha: string }, refuse: Refuse): DeploymentRun {
    const run = this._active(runId, refuse)
    if (run.status !== 'awaiting-confirmation' || run.pendingConfirmation?.stepId !== body.stepId) {
      refuse(409, 'That step is not waiting for your confirmation.')
    }
    if (run.pendingConfirmation!.sha !== body.sha) {
      refuse(
        409,
        'What you confirmed is no longer what would be pushed — look again and confirm the new commit.',
      )
    }
    run.decisions.push({
      action: 'confirm',
      stepId: body.stepId,
      decidedBy: 'person',
      decidedVia: 'web',
      sha: body.sha,
      at: this._at(run),
    })
    delete run.pendingConfirmation
    this._confirmed(run, run.recipe.steps[run.cursor]!)
    run.cursor += 1
    run.status = 'running'
    this._walk(run)
    return run
  }

  /** Answer the version ask: bump to the versions picked, or with none build the current ones again. */
  answerVersion(
    runId: string,
    body: { stepId: string; versions?: Array<{ label: string; version: string }> },
    refuse: Refuse,
  ): DeploymentRun {
    const run = this._active(runId, refuse)
    const pending = run.pendingVersion
    if (run.status !== 'awaiting-confirmation' || pending?.stepId !== body.stepId) {
      return refuse(409, 'That step is not asking which version this build is.')
    }
    const picks = body.versions
    if (picks) {
      const problems = pending.targets.flatMap((t) => {
        const version = picks.find((p) => p.label === t.label)?.version
        if (!version) return [`${t.label} needs a version.`]
        if (!/^\d+(\.\d+)*$/.test(version))
          return [`${t.label}: A version is numbers with dots, such as 5.16.14.`]
        return fakeVersionAbove(version, t.version)
          ? []
          : [`${t.label}: The version must be greater than ${t.version}.`]
      })
      if (problems.length > 0) refuse(400, problems.join(' '))
    }
    run.decisions.push({
      action: picks ? 'bump' : 'keep-version',
      stepId: body.stepId,
      decidedBy: 'person',
      decidedVia: 'web',
      ...(picks ? { versions: picks } : {}),
      at: this._at(run),
    })
    delete run.pendingVersion
    const step = run.recipe.steps[run.cursor]!
    this._pass(run, step)
    run.steps[step.id]!.attempts.at(-1)!.versions = pending.targets.map((t) => {
      const to = picks?.find((p) => p.label === t.label)?.version
      return {
        label: t.label,
        from: t.version,
        to: to ?? t.version,
        buildFrom: t.build,
        buildTo: to ? t.nextBuild : t.build,
      }
    })
    run.cursor += 1
    run.status = 'running'
    this._walk(run)
    return run
  }

  retry(runId: string, body: { stepId: string }, refuse: Refuse): DeploymentRun {
    const run = this._failedAt(runId, body.stepId, refuse)
    delete run.pendingSkip
    run.decisions.push({
      action: 'retry',
      stepId: body.stepId,
      decidedBy: 'person',
      decidedVia: 'web',
      at: this._at(run),
    })
    run.status = 'running'
    run.steps[body.stepId]!.status = 'pending'
    this._walk(run)
    return run
  }

  skip(runId: string, body: { stepId: string }, refuse: Refuse): DeploymentRun {
    const run = this._failedAt(runId, body.stepId, refuse)
    const step = run.recipe.steps[run.cursor]!
    if (!step.optional && step.kind !== 'wait-ci')
      refuse(
        400,
        'Only an optional step or a CI wait can be carried on past; retry it or stop the deployment.',
      )
    if (run.pendingSkip?.stepId !== step.id) {
      const next = run.recipe.steps
        .slice(run.cursor + 1)
        .find((s) => run.steps[s.id]?.status !== 'skipped')
      run.pendingSkip = {
        stepId: step.id,
        error: run.steps[step.id]!.attempts.at(-1)?.error ?? 'The step failed.',
        ...(next ? { next: next.label ?? next.id } : {}),
        askedAt: this._at(run),
      }
      run.decisions.push({
        action: 'skip-requested',
        stepId: step.id,
        decidedBy: 'person',
        decidedVia: 'web',
        at: this._at(run),
      })
      return run
    }
    delete run.pendingSkip
    run.decisions.push({
      action: 'skip',
      stepId: step.id,
      decidedBy: 'person',
      decidedVia: 'web',
      at: this._at(run),
    })
    run.steps[step.id]!.status = 'skipped'
    run.cursor += 1
    run.status = 'running'
    this._walk(run)
    return run
  }

  stop(runId: string, refuse: Refuse): DeploymentRun {
    const run = this._runs.get(runId)
    if (!run) return refuse(409, 'No deployment with that id.')
    if (run.status === 'succeeded' || run.status === 'stopped')
      refuse(409, 'That deployment has already ended.')
    const step = run.recipe.steps[run.cursor]
    run.decisions.push({
      action: 'stop',
      ...(step ? { stepId: step.id } : {}),
      decidedBy: 'person',
      decidedVia: 'web',
      at: this._at(run),
    })
    delete run.pendingConfirmation
    delete run.pendingSkip
    delete run.pendingVersion
    delete run.signIn
    const state = step ? run.steps[step.id] : undefined
    if (state && (state.status === 'running' || state.status === 'waiting')) {
      state.status = 'failed'
      state.attempts.push({
        ...fakeAttempt(step!.id, this._at(run)),
        error: 'Stopped by a person.',
      })
    }
    run.status = 'stopped'
    run.updatedAt = this._at(run)
    return run
  }

  private _whyNot(projectId: string): string | undefined {
    if (!this._recipes.get(projectId)?.steps.length) return 'It has no deployment recipe yet.'
    const active = [...this._runs.values()].find(
      (r) =>
        r.projectId === projectId &&
        (r.status === 'running' || r.status === 'awaiting-confirmation'),
    )
    return active
      ? `This project is already deploying (run ${active.id}) — wait for it to end or stop it first.`
      : undefined
  }

  private _active(runId: string, refuse: Refuse): DeploymentRun {
    const run = this._runs.get(runId)
    if (!run) return refuse(409, 'No deployment with that id.')
    if (run.status !== 'running' && run.status !== 'awaiting-confirmation')
      refuse(409, 'That deployment has already ended.')
    return run
  }

  private _failedAt(runId: string, stepId: string, refuse: Refuse): DeploymentRun {
    const run = this._runs.get(runId)
    if (!run || run.status !== 'failed' || run.recipe.steps[run.cursor]?.id !== stepId) {
      return refuse(409, 'Only the step the deployment failed at can be retried or skipped.')
    }
    return run
  }

  private _at(run: DeploymentRun): number {
    run.updatedAt += MIN
    return run.updatedAt
  }

  private _pass(run: DeploymentRun, step: DeploymentStep): void {
    const state = run.steps[step.id]!
    state.status = 'passed'
    state.attempts.push(fakeAttempt(step.id, this._at(run)))
    this._slackSeen(step, state.attempts.at(-1)!)
  }

  /** A confirmed step goes: a publish records its release, a bump pushes each project; any other passes. */
  private _confirmed(run: DeploymentRun, step: DeploymentStep): void {
    const state = run.steps[step.id]!
    const attempt = state.attempts.at(-1)
    if (step.kind === 'publish-npm' && attempt?.publish) {
      const { package: name, version } = attempt.publish
      state.status = 'passed'
      attempt.endedAt = this._at(run)
      attempt.sha = FAKE_DEPLOY_SHA
      attempt.summary = `Published ${name}@${version}.`
      run.release = {
        package: name,
        version,
        url: fakeNpmPackageUrl(name, version),
        tag: fakeReleaseTag(name, version, step.folder),
        branch: run.checkout?.branch ?? 'main',
      }
      return
    }
    if (step.kind === 'bump-dependents' && attempt?.bumps) {
      state.status = 'passed'
      attempt.endedAt = this._at(run)
      for (const bump of attempt.bumps) if (bump.state === 'changed') bump.state = 'pushed'
      return
    }
    this._pass(run, step)
  }

  /** A publish lists its files: a dry run ends there; else it waits for the version to be confirmed. */
  private _publishing(run: DeploymentRun, step: DeploymentStep): boolean {
    const state = run.steps[step.id]!
    const version = fakeNextVersion(FAKE_NPM_FROM, run.version ?? 'patch')!
    const at = this._at(run)
    const plan = { package: FAKE_NPM_PACKAGE, from: FAKE_NPM_FROM, version, files: FAKE_NPM_FILES }
    if (run.dryRun) {
      state.status = 'passed'
      state.attempts.push({ ...fakeAttempt(step.id, at), publish: { ...plan, dryRun: true } })
      for (const later of run.recipe.steps.slice(run.cursor + 1)) {
        if (run.steps[later.id]!.status === 'pending') run.steps[later.id]!.status = 'skipped'
      }
      return false
    }
    state.status = 'waiting'
    state.attempts.push({ startedAt: at, logBytes: 0, publish: { ...plan } })
    run.status = 'awaiting-confirmation'
    run.pendingConfirmation = {
      stepId: step.id,
      what: `Publish ${FAKE_NPM_PACKAGE}@${version} to npm`,
      branch: run.checkout?.branch ?? 'main',
      sha: FAKE_DEPLOY_SHA,
      commits: [],
      publish: plan,
    }
    return true
  }

  /** A bump moves each project that uses the package, waiting for the whole list to be confirmed. */
  private _bumping(run: DeploymentRun, step: DeploymentStep): void {
    const state = run.steps[step.id]!
    const spec = `^${run.release?.version ?? ''}`
    const bumps = FAKE_NPM_DEPENDENTS.map((d, i) => ({
      projectId: d.projectId,
      state: 'changed' as const,
      field: 'dependencies' as const,
      from: d.from,
      to: spec,
      sha: `${i + 1}`.repeat(40),
    }))
    state.status = 'waiting'
    state.attempts.push({ startedAt: this._at(run), logBytes: 0, bumps })
    run.status = 'awaiting-confirmation'
    run.pendingConfirmation = {
      stepId: step.id,
      what: `Move ${bumps.length} projects to ${FAKE_NPM_PACKAGE} ${spec} on ${step.branch}`,
      branch: step.branch!,
      sha: FAKE_DEPLOY_SHA,
      commits: bumps.map((b) => ({ sha: b.sha, subject: `${b.projectId}: ${b.from} → ${b.to}` })),
      bumps: bumps.map((b) => ({ ...b })),
    }
  }

  private _slackSeen(step: DeploymentStep, attempt: DeploymentStepAttempt): void {
    if (!step.slackChannel) return
    attempt.slack = {
      channel: step.slackChannel,
      state: 'found',
      permalink: FAKE_SLACK_PERMALINK,
      line: FAKE_SLACK_DEPLOY_LINE,
    }
  }

  /**
   * A deploy step's Amplify job, started: it runs until the run is read
   * again. Without an AWS sign-in it holds for one instead, asking the person.
   */
  private _deploying(run: DeploymentRun, step: DeploymentStep): void {
    const state = run.steps[step.id]!
    state.status = 'waiting'
    const at = this._at(run)
    if (!this._signedIn()) {
      state.attempts.push({
        startedAt: at,
        logBytes: 0,
        sha: FAKE_DEPLOY_SHA,
        needsSignIn: 'aws',
        signInHeldSince: at,
      })
      run.signIn = {
        provider: 'aws',
        kind: 'waiting',
        reason: FAKE_AWS_SIGN_IN_NEEDED,
        askedAt: at,
      }
      return
    }
    state.attempts.push({
      startedAt: at,
      logBytes: 0,
      sha: FAKE_DEPLOY_SHA,
      deploy: {
        state: 'pending',
        url: FAKE_AMPLIFY_URL,
        jobId: FAKE_AMPLIFY_JOB_ID,
        status: 'RUNNING',
      },
    })
  }

  private _signedIn(): boolean {
    const ends = Date.parse(this._awsSignInEndsAt() ?? '')
    return Number.isFinite(ends) && ends > this._now()
  }

  /** Read again: a deploy that was running has deployed, and the run goes on. */
  private _deployed(run: DeploymentRun): void {
    const step = run.recipe.steps[run.cursor]
    const state = step ? run.steps[step.id] : undefined
    if (run.status !== 'running' || step?.kind !== 'wait-deploy' || state?.status !== 'waiting')
      return
    const attempt = state.attempts.at(-1)!
    if (attempt.needsSignIn) {
      if (!this._signedIn()) return
      attempt.signInHeldMs = this._at(run) - (attempt.signInHeldSince ?? run.updatedAt)
      delete attempt.signInHeldSince
      delete attempt.needsSignIn
      delete run.signIn
      attempt.deploy = {
        state: 'pending',
        url: FAKE_AMPLIFY_URL,
        jobId: FAKE_AMPLIFY_JOB_ID,
        status: 'RUNNING',
      }
      return
    }
    state.status = 'passed'
    attempt.endedAt = this._at(run)
    attempt.summary = `Amplify job ${FAKE_AMPLIFY_JOB_ID} deployed.`
    attempt.deploy = { ...attempt.deploy!, state: 'passed', status: 'SUCCEED' }
    this._slackSeen(step, attempt)
    run.cursor += 1
    this._walk(run)
  }

  /** Go on step by step: through what runs by itself, up to a confirmation, a failure or the end. */
  private _walk(run: DeploymentRun): void {
    while (run.cursor < run.recipe.steps.length) {
      const step = run.recipe.steps[run.cursor]!
      const state = run.steps[step.id]!
      if (state.status === 'skipped') {
        run.cursor += 1
        continue
      }
      if (step.confirm) {
        state.status = 'waiting'
        run.status = 'awaiting-confirmation'
        run.pendingConfirmation = {
          stepId: step.id,
          what:
            step.kind === 'merge'
              ? `Merges ${step.from} into ${step.branch} (${FAKE_PENDING_COMMITS.length} commits, no PR) and pushes ${step.branch} to GitHub.`
              : `Pushes ${step.branch} to GitHub with ${FAKE_PENDING_COMMITS.length} new commits.`,
          branch: step.branch!,
          sha: FAKE_DEPLOY_SHA,
          commits: FAKE_PENDING_COMMITS,
        }
        return
      }
      if (step.kind === 'bump-version' && state.attempts.length === 0) {
        state.status = 'waiting'
        run.status = 'awaiting-confirmation'
        run.pendingVersion = {
          stepId: step.id,
          branch: step.branch!,
          targets: (step.targets ?? []).map((t) => ({
            label: t.label,
            version: FAKE_VERSION_NOW,
            build: FAKE_BUILD_NOW,
            next: fakeNextPatch(FAKE_VERSION_NOW),
            nextBuild: FAKE_BUILD_NOW + 1,
          })),
          askedAt: this._at(run),
        }
        return
      }
      if (step.kind === 'publish-npm' && state.attempts.length === 0) {
        if (this._publishing(run, step)) return
        run.cursor += 1
        continue
      }
      if (step.kind === 'bump-dependents' && state.attempts.length === 0) {
        this._bumping(run, step)
        return
      }
      if (step.kind === 'wait-deploy' && state.attempts.length === 0) {
        this._deploying(run, step)
        return
      }
      const fails = this._failsOnce.get(run.projectId)
      if (fails?.stepId === step.id && state.attempts.length === 0) {
        state.status = 'failed'
        state.attempts.push({
          ...fakeAttempt(step.id, this._at(run), fails.error),
          ...(fails.environment ? { environment: fails.environment } : {}),
        })
        run.status = 'failed'
        return
      }
      this._pass(run, step)
      run.cursor += 1
    }
    run.status = 'succeeded'
  }
}
