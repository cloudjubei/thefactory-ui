import type {
  DeploymentOutputEvent,
  DeploymentSignInNeed,
  DeploymentStep,
  DeploymentVersionPick,
  ProcessDecisionClient,
} from 'thefactory-tools/types'
import {
  deploymentGroupRunWithRestart,
  isDeploymentCarryOnStep,
  isDeploymentRunActive,
} from 'thefactory-tools/utils'
import { errorBodyField, errorStatus, extractErrorMessage } from '../api/errorMessage'
import {
  answerDeploymentVersion,
  checkDeploymentSignIn,
  checkGroupDeploymentSignIn,
  confirmDeploymentStep,
  getDeploymentPackage,
  getDeploymentRecipe,
  getDeploymentStepLog,
  listDeployments,
  listGroupDeployments,
  retryDeploymentStep,
  revealDeploymentOutput,
  saveDeploymentRecipe,
  skipDeploymentStep,
  startDeployment,
  startGroupDeployment,
  stopDeployment,
} from '../api/deploymentsApi'
import {
  appendDeploymentOutput,
  applyDeploymentAction,
  deploymentLogKey,
  deploymentRefusalSignIn,
  deploymentRevealKey,
  sortDeploymentRuns,
  splitDeploymentProblems,
  startingDeploymentRun,
  upsertDeploymentRun,
} from '../utils/deployment'
import {
  DEPLOYMENT_DECISION_FAILED,
  DEPLOYMENT_LOG_FAILED,
  DEPLOYMENT_READ_FAILED,
  DEPLOYMENT_REVEAL_FAILED,
  DEPLOYMENT_SAVE_FAILED,
  DEPLOYMENT_START_FAILED,
} from '../utils/deploymentConstants'
import type {
  DeploymentAction,
  DeploymentAgentFields,
  DeploymentGroupRunRecord,
  DeploymentGroupStartProject,
  DeploymentOwner,
  DeploymentPendingStart,
  DeploymentReleaseInput,
  DeploymentRunRecord,
  DeploymentState,
} from '../utils/deploymentTypes'

const EMPTY: DeploymentState = {
  recipes: {},
  packages: {},
  runs: {},
  starting: [],
  groupRuns: [],
  notStarted: [],
  pending: [],
  logs: {},
  reveals: {},
  watched: [],
  loaded: false,
  error: null,
  recipeProblems: [],
  savingRecipe: false,
}

const sameAction = (a: DeploymentAction, b: DeploymentAction): boolean =>
  a.kind === b.kind &&
  a.runId === b.runId &&
  ('stepId' in a ? a.stepId : undefined) === ('stepId' in b ? b.stepId : undefined)

const BAD_REQUEST = 400

/**
 * A project's or a group's deployments as their page shows them: each project's
 * recipe, its runs as the backend last sent them, and the decisions on their
 * way shown at once over them — undone, with why, when refused. A decision
 * asked again while one is on its way is not sent twice. The run a decision
 * acts on is the one the backend last sent: a confirmation names the commit it
 * waits on there, a carry-on goes on only where the backend asked it, and a
 * stop only once it was confirmed.
 */
export class DeploymentStore {
  private _state: DeploymentState = EMPTY
  private readonly _listeners = new Set<() => void>()
  private readonly _owner: DeploymentOwner
  private readonly _client: () => ProcessDecisionClient
  private readonly _now: () => number
  private _reads = 0
  private readonly _packageReads = new Map<string, number>()
  private _starts = 0
  private _checks = 0
  private readonly _logReads = new Set<string>()

  constructor(
    owner: DeploymentOwner,
    client: () => ProcessDecisionClient,
    now: () => number = Date.now,
  ) {
    this._owner = owner
    this._client = client
    this._now = now
  }

  subscribe = (listener: () => void): (() => void) => {
    this._listeners.add(listener)
    return () => this._listeners.delete(listener)
  }

  getState = (): DeploymentState => this._state

  private _set(patch: Partial<DeploymentState>): void {
    this._state = { ...this._state, ...patch }
    for (const listener of this._listeners) listener()
  }

  private get _projectIds(): readonly string[] {
    return this._owner.kind === 'project' ? [this._owner.projectId] : this._owner.projectIds
  }

  /** The runs as shown: the backend's, starts on their way first, decisions on their way applied. */
  shownRuns = (): DeploymentRunRecord[] => {
    const now = this._now()
    const runs = Object.values(this._state.runs).map((run) =>
      this._state.pending.reduce((r, action) => applyDeploymentAction(r, action, now), run),
    )
    return sortDeploymentRuns([...this._state.starting, ...runs])
  }

  /** Read every recipe, run and group run again. A read a newer one overtook is dropped. */
  refresh = async (): Promise<void> => {
    const read = ++this._reads
    try {
      const ids = this._projectIds
      const [recipes, runLists, groupRuns] = await Promise.all([
        Promise.all(ids.map((id) => getDeploymentRecipe(id))),
        Promise.all(ids.map((id) => listDeployments(id))),
        this._owner.kind === 'group'
          ? listGroupDeployments(this._owner.groupId)
          : Promise.resolve([]),
      ])
      if (read !== this._reads) return
      let runs = this._state.runs
      for (const run of runLists.flat()) runs = upsertDeploymentRun(runs, run)
      this._set({
        recipes: Object.fromEntries(ids.map((id, i) => [id, recipes[i] ?? null])),
        runs,
        groupRuns,
        loaded: true,
        error: null,
      })
    } catch (err) {
      if (read === this._reads) {
        this._set({ loaded: true, error: extractErrorMessage(err, DEPLOYMENT_READ_FAILED) })
      }
    }
  }

  /** A run the backend sent, kept when it is one of the owner's projects'. */
  onRun = (run: DeploymentRunRecord): void => {
    if (!this._projectIds.includes(run.projectId)) return
    const runs = upsertDeploymentRun(this._state.runs, run)
    if (runs === this._state.runs) return
    const watched =
      isDeploymentRunActive(run.status) && !this._state.watched.includes(run.id)
        ? [...this._state.watched, run.id]
        : this._state.watched
    this._set({ runs, watched })
  }

  onGroupRun = (groupRun: DeploymentGroupRunRecord): void => {
    if (this._owner.kind !== 'group' || groupRun.groupId !== this._owner.groupId) return
    const others = this._state.groupRuns.filter((g) => g.id !== groupRun.id)
    this._set({ groupRuns: [groupRun, ...others] })
  }

  /** A streamed chunk of output: added to a log being shown; a gap reads the log again. */
  onOutput = (event: DeploymentOutputEvent): void => {
    const key = deploymentLogKey(event.runId, event.stepId, event.attempt)
    const log = this._state.logs[key]
    if (!log) return
    const next = appendDeploymentOutput(log, event)
    if (next === 'gap') {
      void this.readLog(event.runId, event.stepId, event.attempt)
      return
    }
    if (next !== log) this._set({ logs: { ...this._state.logs, [key]: next } })
  }

  /**
   * Show a file a step built in Finder: shown at once, and the host's refusal
   * put on that file's line when it cannot.
   */
  revealOutput = async (runId: string, stepId: string, path: string): Promise<boolean> => {
    const key = deploymentRevealKey(runId, stepId, path)
    this._set({ reveals: { ...this._state.reveals, [key]: { shown: true } } })
    try {
      await revealDeploymentOutput(runId, stepId, path)
      return true
    } catch (err) {
      this._set({
        reveals: {
          ...this._state.reveals,
          [key]: { error: extractErrorMessage(err, DEPLOYMENT_REVEAL_FAILED) },
        },
      })
      return false
    }
  }

  /** Read a step attempt's whole output, once at a time. */
  readLog = async (runId: string, stepId: string, attempt: number): Promise<void> => {
    if (attempt < 1) return
    const key = deploymentLogKey(runId, stepId, attempt)
    if (this._logReads.has(key)) return
    this._logReads.add(key)
    try {
      const log = await getDeploymentStepLog(runId, stepId, { attempt })
      this._set({ logs: { ...this._state.logs, [key]: { text: log.text, size: log.size } } })
    } catch (err) {
      this._set({ error: extractErrorMessage(err, DEPLOYMENT_LOG_FAILED) })
    } finally {
      this._logReads.delete(key)
    }
  }

  /**
   * Read the package the project's publish puts out. One that fails stays
   * unread; a read a newer one overtook is dropped.
   */
  readPackage = async (projectId: string): Promise<void> => {
    const read = (this._packageReads.get(projectId) ?? 0) + 1
    this._packageReads.set(projectId, read)
    try {
      const pkg = await getDeploymentPackage(projectId)
      if (read !== this._packageReads.get(projectId)) return
      this._set({ packages: { ...this._state.packages, [projectId]: pkg } })
    } catch {
      return
    }
  }

  /** Save the recipe; a refusal's problems come back one by one. True when saved. */
  saveRecipe = async (projectId: string, steps: DeploymentStep[]): Promise<boolean> => {
    if (this._state.savingRecipe) return false
    this._set({ savingRecipe: true, recipeProblems: [] })
    try {
      const recipe = await saveDeploymentRecipe(projectId, steps)
      this._set({
        savingRecipe: false,
        recipes: { ...this._state.recipes, [projectId]: recipe },
      })
      return true
    } catch (err) {
      const message = extractErrorMessage(err, DEPLOYMENT_SAVE_FAILED)
      this._set({
        savingRecipe: false,
        recipeProblems:
          errorStatus(err) === BAD_REQUEST ? splitDeploymentProblems(message) : [message],
      })
      return false
    }
  }

  clearRecipeProblems = (): void => {
    if (this._state.recipeProblems.length > 0) this._set({ recipeProblems: [] })
  }

  /**
   * Look again at the sign-in a start of these projects with these skips
   * would ask for first. A check a newer one overtook is dropped; one that
   * fails leaves it unknown, and Start finds out from the backend.
   */
  checkSignIn = async (
    projects: ReadonlyArray<{ projectId: string; skipStepIds?: readonly string[] }>,
  ): Promise<void> => {
    const check = ++this._checks
    const skipsOf = (skips: readonly string[] | undefined) =>
      skips && skips.length > 0 ? { skipStepIds: [...skips] } : {}
    try {
      const need =
        this._owner.kind === 'group'
          ? projects.length === 0
            ? null
            : await checkGroupDeploymentSignIn(this._owner.groupId, {
                projects: projects.map((p) => ({
                  projectId: p.projectId,
                  ...skipsOf(p.skipStepIds),
                })),
              })
          : await checkDeploymentSignIn(this._owner.projectId, skipsOf(projects[0]?.skipStepIds))
      if (check === this._checks) this._set({ signInNeed: need })
    } catch {
      if (check === this._checks) this._set({ signInNeed: undefined })
    }
  }

  /** The start waiting for a sign-in goes, once the person signed in. */
  resumeStart = async (): Promise<boolean> => {
    const ask = this._state.signInAsk
    if (!ask) return false
    this._set({ signInAsk: undefined, signInNeed: null })
    if (ask.start.kind === 'group') return this.startGroup(ask.start)
    const { kind: _kind, projectId, ...input } = ask.start
    return (await this.start(projectId, input)) !== undefined
  }

  /** The person left the start waiting for a sign-in. */
  dismissSignInAsk = (): void => {
    if (this._state.signInAsk) this._set({ signInAsk: undefined })
  }

  private _askSignIn(need: DeploymentSignInNeed, start: DeploymentPendingStart): void {
    this._set({ signInAsk: { need, start }, signInNeed: need, error: null })
  }

  /**
   * Start a project's deployment, shown at once; once at a time per project.
   * Named a group deployment, it starts again there, in its ended run's
   * place. A start that needs a sign-in first waits for it instead.
   */
  start = async (
    projectId: string,
    input: {
      title: string
      skipStepIds: string[]
      agent: DeploymentAgentFields
      groupRunId?: string
      /** The version and dry run, for a recipe that publishes. */
      release?: DeploymentReleaseInput
    },
  ): Promise<DeploymentRunRecord | undefined> => {
    const recipe = this._state.recipes[projectId]
    if (!recipe || this._busyProject(projectId)) return undefined
    const pending: DeploymentPendingStart = { kind: 'project', projectId, ...input }
    const known = this._state.signInNeed
    if (known && !input.groupRunId) {
      this._askSignIn(known, pending)
      return undefined
    }
    const starting = startingDeploymentRun({
      projectId,
      title: input.title,
      recipe,
      skipStepIds: input.skipStepIds,
      now: this._now(),
      seq: ++this._starts,
      ...(input.groupRunId ? { groupRunId: input.groupRunId } : {}),
    })
    this._set({ starting: [...this._state.starting, starting], error: null })
    try {
      const run = await startDeployment(projectId, {
        ...input.agent,
        ...(input.skipStepIds.length > 0 ? { skipStepIds: input.skipStepIds } : {}),
        ...(input.groupRunId ? { groupRunId: input.groupRunId } : {}),
        ...(input.release ? { version: input.release.version } : {}),
        ...(input.release?.dryRun ? { dryRun: true } : {}),
        decidedVia: this._client(),
      })
      this._set({
        starting: this._state.starting.filter((r) => r.id !== starting.id),
        runs: upsertDeploymentRun(this._state.runs, run),
        watched: [...this._state.watched, run.id],
        ...(input.groupRunId ? { groupRuns: this._restartedIn(input.groupRunId, run) } : {}),
      })
      return run
    } catch (err) {
      const need = deploymentRefusalSignIn(errorBodyField(err, 'signIn'))
      this._set({ starting: this._state.starting.filter((r) => r.id !== starting.id) })
      if (need) this._askSignIn(need, pending)
      else this._set({ error: extractErrorMessage(err, DEPLOYMENT_START_FAILED) })
      return undefined
    }
  }

  private _restartedIn(groupRunId: string, run: DeploymentRunRecord) {
    return this._state.groupRuns.map((group) => {
      if (group.id !== groupRunId || group.runIds.includes(run.id)) return group
      const previous = group.runIds.find((id) => this._state.runs[id]?.projectId === run.projectId)
      return deploymentGroupRunWithRestart(group, {
        ...(previous ? { previousRunId: previous } : {}),
        runId: run.id,
        projectId: run.projectId,
      })
    })
  }

  /** Start several of a group's projects at once; the ones that could not start are kept with why. */
  startGroup = async (input: {
    projects: Array<DeploymentGroupStartProject & { title: string }>
    agent: DeploymentAgentFields
  }): Promise<boolean> => {
    if (this._owner.kind !== 'group') return false
    const projects = input.projects.filter(
      (p) => this._state.recipes[p.projectId] && !this._busyProject(p.projectId),
    )
    if (projects.length === 0) return false
    const pending: DeploymentPendingStart = { kind: 'group', projects, agent: input.agent }
    const known = this._state.signInNeed
    if (known) {
      this._askSignIn(known, pending)
      return false
    }
    const now = this._now()
    const starting = projects.map((p) =>
      startingDeploymentRun({
        projectId: p.projectId,
        title: p.title,
        recipe: this._state.recipes[p.projectId]!,
        skipStepIds: p.skipStepIds ?? [],
        now,
        seq: ++this._starts,
      }),
    )
    const ids = new Set(starting.map((r) => r.id))
    this._set({ starting: [...this._state.starting, ...starting], notStarted: [], error: null })
    try {
      const started = await startGroupDeployment(this._owner.groupId, {
        ...input.agent,
        projects: projects.map(({ projectId, skipStepIds }) => ({
          projectId,
          ...(skipStepIds && skipStepIds.length > 0 ? { skipStepIds } : {}),
        })),
        decidedVia: this._client(),
      })
      let runs = this._state.runs
      for (const run of started.runs) runs = upsertDeploymentRun(runs, run)
      this._set({
        starting: this._state.starting.filter((r) => !ids.has(r.id)),
        runs,
        watched: [...this._state.watched, ...started.runs.map((r) => r.id)],
        groupRuns: [
          started.groupRun,
          ...this._state.groupRuns.filter((g) => g.id !== started.groupRun.id),
        ],
        notStarted: started.notStarted ?? started.groupRun.notStarted ?? [],
      })
      return true
    } catch (err) {
      const need = deploymentRefusalSignIn(errorBodyField(err, 'signIn'))
      this._set({ starting: this._state.starting.filter((r) => !ids.has(r.id)) })
      if (need) this._askSignIn(need, pending)
      else this._set({ error: extractErrorMessage(err, DEPLOYMENT_START_FAILED) })
      return false
    }
  }

  private _busyProject(projectId: string): boolean {
    return this.shownRuns().some(
      (r) => r.projectId === projectId && isDeploymentRunActive(r.status),
    )
  }

  /** Confirm the step a run waits on, with the commit the backend says it waits on. */
  confirm = (runId: string, stepId: string): Promise<boolean> => {
    const pending = this._state.runs[runId]?.pendingConfirmation
    if (!pending || pending.stepId !== stepId) return Promise.resolve(false)
    return this._decide({ kind: 'confirm', runId, stepId }, () =>
      confirmDeploymentStep(runId, { stepId, sha: pending.sha, decidedVia: this._client() }),
    )
  }

  /** Answer a version ask: bump to `versions`, or with none build the current ones again. */
  answerVersion = (
    runId: string,
    stepId: string,
    versions?: DeploymentVersionPick[],
  ): Promise<boolean> => {
    if (this._state.runs[runId]?.pendingVersion?.stepId !== stepId) return Promise.resolve(false)
    return this._decide({ kind: 'answer-version', runId, stepId, bump: !!versions }, () =>
      answerDeploymentVersion(runId, {
        stepId,
        ...(versions ? { versions } : {}),
        decidedVia: this._client(),
      }),
    )
  }

  retry = (runId: string, stepId: string): Promise<boolean> =>
    this._decide({ kind: 'retry', runId, stepId }, () =>
      retryDeploymentStep(runId, { stepId, decidedVia: this._client() }),
    )

  /** The first Carry on on a failed optional step: the backend asks once more, nothing goes on yet. */
  askCarryOn = (runId: string, stepId: string): Promise<boolean> => {
    const run = this._state.runs[runId]
    const step = run?.recipe.steps[run.cursor]
    if (!run || run.status !== 'failed' || step?.id !== stepId || !isDeploymentCarryOnStep(step)) {
      return Promise.resolve(false)
    }
    if (run.pendingSkip?.stepId === stepId) return Promise.resolve(true)
    return this._decide({ kind: 'ask-carry-on', runId, stepId }, () =>
      skipDeploymentStep(runId, { stepId, decidedVia: this._client() }),
    )
  }

  /** The second Carry on: sent only once the backend itself asked about that step. */
  carryOn = (runId: string, stepId: string): Promise<boolean> => {
    if (this._state.runs[runId]?.pendingSkip?.stepId !== stepId) return Promise.resolve(false)
    return this._decide({ kind: 'carry-on', runId, stepId }, () =>
      skipDeploymentStep(runId, { stepId, decidedVia: this._client() }),
    )
  }

  /** Stop asks first: nothing is stopped until `confirmStop`. */
  requestStop = (runId: string): void => {
    this._set({ stopAsked: runId })
  }

  cancelStop = (): void => {
    if (this._state.stopAsked !== undefined) this._set({ stopAsked: undefined })
  }

  /** Stop the run whose Stop was asked about; any other run is left alone. */
  confirmStop = (runId: string): Promise<boolean> => {
    if (this._state.stopAsked !== runId) return Promise.resolve(false)
    this._set({ stopAsked: undefined })
    return this._decide({ kind: 'stop', runId }, () =>
      stopDeployment(runId, { decidedVia: this._client() }),
    )
  }

  private async _decide(
    action: DeploymentAction,
    send: () => Promise<DeploymentRunRecord>,
  ): Promise<boolean> {
    if (this._state.pending.some((a) => sameAction(a, action))) return false
    this._set({ pending: [...this._state.pending, action], error: null })
    const settle = () => this._state.pending.filter((a) => !sameAction(a, action))
    try {
      const run = await send()
      this._set({ pending: settle(), runs: upsertDeploymentRun(this._state.runs, run) })
      return true
    } catch (err) {
      this._set({ pending: settle(), error: extractErrorMessage(err, DEPLOYMENT_DECISION_FAILED) })
      return false
    }
  }

  dismissError = (): void => {
    if (this._state.error !== null) this._set({ error: null })
  }
}
