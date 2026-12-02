import type {
  DeploymentGroupRun,
  DeploymentRecipe,
  DeploymentRun,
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
} from './fixtures/deployments'
import { FAKE_GROUP_ID, MEMBERS } from './fixtures/projects'

const MIN = 60_000
const DAY = 24 * 60 * MIN

type Refuse = (status: 400 | 409, message: string) => never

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
}

const waits = (step: DeploymentStep) => step.kind === 'wait-ci' || step.kind === 'wait-deploy'

/** Why steps cannot run, worded as the real backend words it. */
export function fakeRecipeProblems(steps: readonly DeploymentStep[]): string[] {
  if (steps.length === 0) return ['A deployment recipe needs at least one step.']
  const problems: string[] = []
  let checkedOut = false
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
    if ((step.kind === 'push' || step.kind === 'merge') && step.branch) placed.add(step.branch)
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
  private readonly _failsOnce = new Map<string, { stepId: string; error: string }>()
  private _next = 1

  constructor() {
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

  start(
    projectId: string,
    body: { skipStepIds?: string[] },
    refuse: Refuse,
    groupRunId?: string,
  ): DeploymentRun {
    const reason = this._whyNot(projectId)
    if (reason) refuse(409, reason)
    const recipe = this._recipes.get(projectId)!
    const skipped = new Set(body.skipStepIds ?? [])
    const run: DeploymentRun = {
      id: `deploy-${this._next++}`,
      projectId,
      ...(groupRunId ? { groupRunId } : {}),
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
    }
    this._walk(run)
    this._runs.set(run.id, run)
    return run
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
    this._pass(run, run.recipe.steps[run.cursor]!)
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
    if (!step.optional)
      refuse(400, 'Only an optional step can be carried on past; retry it or stop the deployment.')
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

  private _slackSeen(step: DeploymentStep, attempt: DeploymentStepAttempt): void {
    if (!step.slackChannel) return
    attempt.slack = {
      channel: step.slackChannel,
      state: 'found',
      permalink: FAKE_SLACK_PERMALINK,
      line: FAKE_SLACK_DEPLOY_LINE,
    }
  }

  /** A deploy step's Amplify job, started: it runs until the run is read again. */
  private _deploying(run: DeploymentRun, step: DeploymentStep): void {
    const state = run.steps[step.id]!
    state.status = 'waiting'
    state.attempts.push({
      startedAt: this._at(run),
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

  /** Read again: a deploy that was running has deployed, and the run goes on. */
  private _deployed(run: DeploymentRun): void {
    const step = run.recipe.steps[run.cursor]
    const state = step ? run.steps[step.id] : undefined
    if (run.status !== 'running' || step?.kind !== 'wait-deploy' || state?.status !== 'waiting')
      return
    const attempt = state.attempts.at(-1)!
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
      if (step.kind === 'wait-deploy' && state.attempts.length === 0) {
        this._deploying(run, step)
        return
      }
      const fails = this._failsOnce.get(run.projectId)
      if (fails?.stepId === step.id && state.attempts.length === 0) {
        state.status = 'failed'
        state.attempts.push(fakeAttempt(step.id, this._at(run), fails.error))
        run.status = 'failed'
        return
      }
      this._pass(run, step)
      run.cursor += 1
    }
    run.status = 'succeeded'
  }
}
