import type { GoalLoopAnswer, GoalLoopView, ProcessDecisionClient } from 'thefactory-tools/types'
import { goalAgentProblems, isGoalAgentAway, isSameGoalAgent } from 'thefactory-tools/utils'
import { errorBodyField, extractErrorMessage } from '../api/errorMessage'
import {
  goOnGoalLoop,
  lookAtGoalLoop,
  raiseGoalLoopBudget,
  readGoalLoop,
  readGoalLoopDiff,
  reviveGoalLoop,
  saveGoalLoopAgents,
  signOffGoalLoop,
  startGoalLoop,
  stopGoalLoop,
  tryGoalLoopAgentAgain,
} from '../api/goalLoopApi'
import {
  applyGoalLoopAction,
  goalLoopActionWaits,
  sameGoalLoopAction,
} from '../utils/goalLoopActions'
import {
  goalAgentAsked,
  goalAgentDraftsOf,
  goalAgentListOf,
  goalAgentRefusalText,
  goalAgentsCountFrom,
  isSameGoalAgentList,
  keyedGoalAgents,
} from '../utils/goalLoopAgents'
import {
  goalLoopCanStop,
  goalLoopDiffKey,
  goalSignOffPanel,
  goalSignOffReady,
} from '../utils/goalLoopView'
import { GOAL_LOOP_COPY } from '../utils/goalLoopViewConstants'
import type {
  GoalAgentDraft,
  GoalAgentsDraft,
  GoalAgentsRefusal,
  GoalLoopAction,
  GoalLoopDecidedBody,
  GoalLoopDiffRef,
  GoalLoopDiffState,
  GoalLoopStart,
  GoalLoopStartForm,
  GoalLoopState,
} from '../utils/goalLoopViewTypes'

const EMPTY: GoalLoopState = {
  answer: undefined,
  loaded: false,
  error: null,
  pending: [],
  starting: false,
  look: undefined,
  stopAsked: false,
  choosing: false,
  diffs: {},
  agentsDraft: undefined,
  agentsRefusal: undefined,
  agentsSaved: undefined,
  startForm: { budget: '' },
}

/** Whether what a refused try was about is over: its agent is not away any more, or not in the loop's list. */
function isTriedSince(
  { agents }: GoalLoopView,
  refusal: GoalAgentsRefusal | undefined,
  draft: GoalAgentsDraft | undefined,
): boolean {
  if (refusal?.of !== 'try-again' || refusal.id === undefined) return false
  const row = (draft?.rows ?? goalAgentDraftsOf(agents)).find(({ id }) => id === refusal.id)
  return !row || !agents.find((agent) => isSameGoalAgent(agent, row))?.away
}

/**
 * A project's goal loop as its page shows it: the backend's last answer, and
 * the person's actions on their way shown at once over it — undone, with why,
 * when refused. An action asked again while it is on its way is not sent
 * twice; one that undoes another still on its way is sent once that has settled,
 * and not at all when there is then nothing left to undo. An answer that arrives while an action is on its way may be newer than
 * the action's own, so the loop is then read again before the action counts as
 * done. The look “since your last look” counts from is held from the first
 * answer on, so noting this look never empties what the person came to read.
 *
 * The changes to the loop's agents are the person's until they are saved: no
 * answer takes them away, and a save that is refused gives them back. So is what
 * was filled in for a start, until a loop was started on it.
 */
export class GoalLoopStore {
  private _state: GoalLoopState = EMPTY
  private readonly _listeners = new Set<() => void>()
  private readonly _projectId: string
  private _client: () => ProcessDecisionClient
  private _now: () => number
  private _answers = 0
  private _lookOf: string | undefined
  /** The shown error is a read that failed: the next answer ends it, and nothing else does. */
  private _unread = false
  private _settled: Promise<unknown> = Promise.resolve()
  /** The last save of the agents, or try of one: the next is sent on the list it left. */
  private _agentsSettled: Promise<unknown> = Promise.resolve()

  constructor(
    projectId: string,
    client: () => ProcessDecisionClient,
    now: () => number = Date.now,
  ) {
    this._projectId = projectId
    this._client = client
    this._now = now
  }

  /** Who decides from here on, and by which clock: the page that is open. */
  serve(client: () => ProcessDecisionClient, now: () => number): void {
    this._client = client
    this._now = now
  }

  subscribe = (listener: () => void): (() => void) => {
    this._listeners.add(listener)
    return () => this._listeners.delete(listener)
  }

  getState = (): GoalLoopState => this._state

  /** Take a change of the state. What was asked of one loop, its stop, a new one after it or other agents, ends with it. */
  private _set(patch: Partial<GoalLoopState>): void {
    const before = this._state.answer?.loop?.id
    this._state = { ...this._state, ...patch }
    const loop = this.shownLoop()
    const same = loop?.id === before ? loop : undefined
    const { stopAsked, choosing, agentsDraft: draft, agentsRefusal, agentsSaved } = this._state
    const isDraft =
      !!draft && !!same && !isSameGoalAgentList(draft.rows, goalAgentDraftsOf(same.agents))
    this._state = {
      ...this._state,
      stopAsked: stopAsked && same !== undefined && goalLoopCanStop(same),
      choosing: choosing && same !== undefined && !goalLoopCanStop(same),
      agentsDraft: isDraft ? draft : undefined,
      agentsRefusal:
        loop?.id === before &&
        !(same && isTriedSince(same, agentsRefusal, isDraft ? draft : undefined))
          ? agentsRefusal
          : undefined,
      agentsSaved: same && !isDraft ? agentsSaved : undefined,
    }
    for (const listener of this._listeners) listener()
  }

  private _take(answer: GoalLoopAnswer): void {
    this._answers++
    const { loop } = answer
    const known = this._lookOf === loop?.id
    this._lookOf = loop?.id
    this._set({
      answer,
      loaded: true,
      ...(known ? {} : { look: loop?.look }),
      ...(this._unread ? { error: null } : {}),
    })
    this._unread = false
  }

  /** The loop as shown: the backend's, with every action on its way applied. */
  shownLoop = (): GoalLoopView | undefined => {
    const loop = this._state.answer?.loop
    const now = this._now()
    return loop && this._state.pending.reduce((l, a) => applyGoalLoopAction(l, a, now), loop)
  }

  /** Read the loop again. A read another answer overtook is dropped. */
  refresh = async (): Promise<void> => {
    const at = this._answers
    try {
      const answer = await readGoalLoop(this._projectId)
      if (at === this._answers) this._take(answer)
    } catch (err) {
      if (at !== this._answers) return
      this._unread = this._unread || this._state.error === null
      this._set({
        loaded: true,
        ...(this._unread ? { error: extractErrorMessage(err, GOAL_LOOP_COPY.loadFailed) } : {}),
      })
    }
  }

  /** The page opens. What was typed and not saved when it was left is still there, and the loop as it was known then until it is read. */
  enter = async (): Promise<void> => {
    if (!this._state.loaded) return this.refresh()
    this._set({ stopAsked: false, agentsSaved: undefined })
    await this.openAgain()
  }

  /**
   * The person is back after a while: “since your last look” counts from the
   * loop's own record again, as on a first opening. A look noted before that,
   * and answered only now, is older than the record.
   */
  openAgain = async (): Promise<void> => {
    this._lookOf = undefined
    this._answers++
    await this.refresh()
  }

  /** Try a first read that failed again. */
  readAgain = async (): Promise<void> => {
    this._setError(null)
    this._set({ loaded: this._state.answer !== undefined })
    await this.refresh()
  }

  /** Show why something the person asked for was refused, or put the shown reason away. */
  private _setError(error: string | null): void {
    this._unread = false
    this._set({ error })
  }

  /** What the backend sent by itself, kept when it is this project's. */
  onAnswer = (answer: GoalLoopAnswer): void => {
    if (answer.projectId === this._projectId) this._take(answer)
  }

  private async _settle(answers: number, answer: GoalLoopAnswer): Promise<void> {
    if (answers === this._answers) this._take(answer)
    else await this.refresh()
  }

  private async _act(
    action: GoalLoopAction,
    send: (decided: GoalLoopDecidedBody) => Promise<GoalLoopAnswer>,
  ): Promise<boolean> {
    const { pending } = this._state
    const twice = goalLoopActionWaits(action)
      ? pending.filter(goalLoopActionWaits).slice(-1)
      : pending
    if (twice.some((a) => sameGoalLoopAction(a, action))) return false
    this._setError(null)
    this._set({ pending: [...pending, action] })
    if (!goalLoopActionWaits(action)) return this._send(action, send)
    const undoes = pending.some(goalLoopActionWaits)
    const sent = this._settled.then(() => {
      if (!undoes || this._applies(action)) return this._send(action, send)
      this._drop(action)
      return false
    })
    this._settled = sent
    return sent
  }

  /** Whether an action still changes the loop as the backend has it. */
  private _applies(action: GoalLoopAction): boolean {
    const loop = this._state.answer?.loop
    return !!loop && applyGoalLoopAction(loop, action, this._now()) !== loop
  }

  private _drop(action: GoalLoopAction): void {
    this._set(this._without(action))
  }

  private async _send(
    action: GoalLoopAction,
    send: (decided: GoalLoopDecidedBody) => Promise<GoalLoopAnswer>,
  ): Promise<boolean> {
    const answers = this._answers
    try {
      await this._settle(answers, await send({ decidedVia: this._client() }))
      this._drop(action)
      return true
    } catch (err) {
      this._drop(action)
      this._setError(extractErrorMessage(err, GOAL_LOOP_COPY.actionFailed))
      void this._reread()
      return false
    }
  }

  /** Read again what a refused action was decided on, leaving the refusal in place. */
  private async _reread(): Promise<void> {
    const at = this._answers
    try {
      const answer = await readGoalLoop(this._projectId)
      if (at === this._answers) this._take(answer)
    } catch {
      return
    }
  }

  /**
   * Start a loop, once at a time; a start without a goal or a budget is not sent.
   * One pressed while the loop before it is being stopped waits for that, and is
   * not sent when that loop goes on.
   */
  start = async ({ goalId, spendCapUsd, agents }: GoalLoopStart): Promise<boolean> => {
    if (this._state.starting || !goalId || !(spendCapUsd > 0)) return false
    this._setError(null)
    this._set({ starting: true, agentsRefusal: undefined })
    if (this._state.pending.some(goalLoopActionWaits)) {
      await this._settled
      const loop = this.shownLoop()
      if (loop && goalLoopCanStop(loop)) {
        this._set({ starting: false })
        return false
      }
    }
    const answers = this._answers
    try {
      await this._settle(
        answers,
        await startGoalLoop({
          projectId: this._projectId,
          goalId,
          spendCapUsd,
          agents: agents.map(goalAgentAsked),
          decidedVia: this._client(),
        }),
      )
      this._set({ starting: false, choosing: false, startForm: { budget: '' } })
      return true
    } catch (err) {
      const refusal = this._agentsRefusal('start', err, agents)
      if (refusal.id !== undefined) this._set({ starting: false, agentsRefusal: refusal })
      else {
        this._set({ starting: false })
        this._setError(refusal.text)
      }
      return false
    }
  }

  /** Why a list was refused, and which agent of it that is about. */
  private _agentsRefusal(
    of: GoalAgentsRefusal['of'],
    err: unknown,
    rows: readonly GoalAgentDraft[],
  ): GoalAgentsRefusal {
    const agentAt = errorBodyField(err, 'agentAt')
    const id = typeof agentAt === 'number' ? rows[agentAt]?.id : undefined
    const text = goalAgentRefusalText(extractErrorMessage(err, GOAL_LOOP_COPY.actionFailed))
    return { of, text, ...(id === undefined ? {} : { id }) }
  }

  /** Fill in the start of a loop; what is left out stays as it is. */
  fillStart = (filled: Partial<GoalLoopStartForm>): void => {
    this._set({
      startForm: { ...this._state.startForm, ...filled },
      ...(filled.agents ? { agentsRefusal: undefined } : {}),
    })
  }

  /** The list of agents as the person has it: with their changes, else as it is saved. */
  agentRows = (): readonly GoalAgentDraft[] => {
    const { agentsDraft } = this._state
    return agentsDraft?.rows ?? goalAgentDraftsOf(this.shownLoop()?.agents ?? [])
  }

  /** Change the list of agents; nothing is sent before `saveAgents`. */
  editAgents = (make: (rows: readonly GoalAgentDraft[]) => readonly GoalAgentDraft[]): void => {
    const loop = this.shownLoop()
    if (!loop) return
    const from = this._state.agentsDraft?.from ?? goalAgentDraftsOf(loop.agents)
    this._set({
      agentsDraft: { rows: make(this.agentRows()), from },
      agentsRefusal: undefined,
      agentsSaved: undefined,
    })
  }

  /** Put the changes away: the list is the loop's own again. */
  undoAgents = (): void => {
    this._set({ agentsDraft: undefined, agentsRefusal: undefined, agentsSaved: undefined })
  }

  /** The list was left: what its last save, or a try, said has been read. Why a save was refused stays with the changes. */
  leaveAgents = (): void => {
    const { agentsSaved, agentsRefusal } = this._state
    const isRead = agentsRefusal?.of === 'try-again'
    if (agentsSaved === undefined && !isRead) return
    this._set({ agentsSaved: undefined, ...(isRead ? { agentsRefusal: undefined } : {}) })
  }

  /** Send one change of the agents after the one before it has settled. */
  private _inTurn(send: () => Promise<boolean>): Promise<boolean> {
    const sent = this._agentsSettled.then(send)
    this._agentsSettled = sent
    return sent
  }

  /** The loop's list as the backend told it last: what a change of it was decided on. */
  private _lastRead(loopId: string) {
    const loop = this._state.answer?.loop
    return goalAgentListOf(loop?.id === loopId ? loop.agents : [])
  }

  /**
   * Save the list of agents as the person has it, shown at once. Not sent while
   * the shared rules already refuse an agent of it.
   */
  saveAgents = (): Promise<boolean> => {
    const loop = this.shownLoop()
    const draft = this._state.agentsDraft
    if (!loop || !draft || draft.rows.length === 0) return Promise.resolve(false)
    if (goalAgentProblems(draft.rows).length > 0) return Promise.resolve(false)
    const { from } = draft
    const rows = keyedGoalAgents(draft.rows)
    const action: GoalLoopAction = { kind: 'agents', loopId: loop.id, rows }
    this._setError(null)
    this._set({
      pending: [...this._state.pending, action],
      agentsDraft: undefined,
      agentsRefusal: undefined,
      agentsSaved: goalAgentsCountFrom(loop),
    })
    return this._inTurn(async () => {
      const answers = this._answers
      try {
        await this._settle(
          answers,
          await saveGoalLoopAgents(loop.id, {
            agents: rows.map(goalAgentAsked),
            lastRead: this._lastRead(loop.id),
            decidedVia: this._client(),
          }),
        )
        const later = this._state.agentsDraft
        const agents = this._state.answer?.loop?.agents
        this._set({
          ...this._without(action),
          ...(later && agents
            ? { agentsDraft: { ...later, from: goalAgentDraftsOf(agents) } }
            : {}),
        })
        return true
      } catch (err) {
        this._giveBack(action, { rows, from }, this._agentsRefusal('save', err, rows))
        void this._reread()
        return false
      }
    })
  }

  private _without(action: GoalLoopAction): Pick<GoalLoopState, 'pending'> {
    return { pending: this._state.pending.filter((a) => a !== action) }
  }

  /**
   * A refused save: the changes are the person's again, with why. What they
   * changed since is kept instead, with the reason at the agent it is about; a
   * list saved since says itself how it went.
   */
  private _giveBack(
    action: Extract<GoalLoopAction, { kind: 'agents' }>,
    draft: NonNullable<GoalLoopState['agentsDraft']>,
    refusal: GoalAgentsRefusal,
  ): void {
    const { pending } = this._without(action)
    if (pending.some(({ kind }) => kind === 'agents')) return this._set({ pending })
    const later = this._state.agentsDraft
    const refused = draft.rows.find(({ id }) => id === refusal.id)
    const id = later
      ? later.rows.find((row) => refused && isSameGoalAgent(row, refused))?.id
      : refusal.id
    const { of, text } = refusal
    this._set({
      pending,
      agentsDraft: { rows: later?.rows ?? draft.rows, from: draft.from },
      agentsRefusal: { of, text, ...(id === undefined ? {} : { id }) },
      agentsSaved: undefined,
    })
  }

  /** Have an agent that is away tried again at once. It is an act on the saved list: changes that are not saved stay as they are. */
  tryAgentAgain = (id: string): Promise<boolean> => {
    const loop = this.shownLoop()
    const agent = this.agentRows().find((row) => row.id === id)
    const held = agent && loop?.agents.find((of) => isSameGoalAgent(of, agent))
    if (!loop || !held?.away?.failure || !isGoalAgentAway(held, this._now())) {
      return Promise.resolve(false)
    }
    const action: GoalLoopAction = { kind: 'try-again', loopId: loop.id, agent: held }
    this._setError(null)
    this._set({ pending: [...this._state.pending, action], agentsRefusal: undefined })
    return this._inTurn(async () => {
      const answers = this._answers
      const lastRead = this._lastRead(loop.id)
      const agentAt = lastRead.findIndex((of) => isSameGoalAgent(of, held))
      if (agentAt < 0) {
        this._drop(action)
        return false
      }
      try {
        const body = { agentAt, lastRead, decidedVia: this._client() }
        await this._settle(answers, await tryGoalLoopAgentAgain(loop.id, body))
        this._drop(action)
        return true
      } catch (err) {
        const row = this.agentRows().find((of) => isSameGoalAgent(of, held))
        const { text } = this._agentsRefusal('try-again', err, [])
        this._set({
          ...this._without(action),
          agentsRefusal: { of: 'try-again', text, ...(row ? { id: row.id } : {}) },
        })
        void this._reread()
        return false
      }
    })
  }

  /** “New loop” under one that is over: its page gives way to the start. */
  chooseNew = (): void => {
    const loop = this.shownLoop()
    if (loop && !goalLoopCanStop(loop)) this._set({ choosing: true })
  }

  /** “Back” from that start: the loop's page again, unless a start is on its way. */
  leaveNew = (): void => {
    if (this._state.choosing && !this._state.starting) this._set({ choosing: false })
  }

  /** Stop asks first: nothing is stopped until `confirmStop`. */
  requestStop = (): void => {
    const loop = this.shownLoop()
    if (loop && goalLoopCanStop(loop)) this._set({ stopAsked: true })
  }

  cancelStop = (): void => {
    if (this._state.stopAsked) this._set({ stopAsked: false })
  }

  /** Stop the loop whose Stop was asked about. */
  confirmStop = (): Promise<boolean> => {
    const loop = this.shownLoop()
    if (!this._state.stopAsked || !loop) return Promise.resolve(false)
    this._set({ stopAsked: false })
    return this._act({ kind: 'stop', loopId: loop.id }, (body) => stopGoalLoop(loop.id, body))
  }

  revive = (): Promise<boolean> => {
    const loop = this.shownLoop()
    if (loop?.state !== 'stopped' && loop?.state !== 'ended') return Promise.resolve(false)
    return this._act({ kind: 'revive', loopId: loop.id }, (body) => reviveGoalLoop(loop.id, body))
  }

  goOn = (): Promise<boolean> => {
    const loop = this.shownLoop()
    const kind = loop?.waits?.kind
    if (!loop || (kind !== 'host-fault' && kind !== 'not-confirmed')) return Promise.resolve(false)
    return this._act({ kind: 'go-on', loopId: loop.id }, (body) => goOnGoalLoop(loop.id, body))
  }

  raiseBudget = (byUsd: number): Promise<boolean> => {
    const loop = this.shownLoop()
    if (!loop || !(byUsd > 0)) return Promise.resolve(false)
    return this._act(
      { kind: 'budget', loopId: loop.id, byUsd, toUsd: loop.budgetUsd + byUsd },
      (body) => raiseGoalLoopBudget(loop.id, { byUsd, ...body }),
    )
  }

  /** Approve the commit that was read; not before every change it is decided on has been. */
  approve = (): Promise<boolean> => {
    const loop = this.shownLoop()
    const panel = loop && goalSignOffPanel(loop)
    if (!panel || !goalSignOffReady(panel, this._state.diffs)) return Promise.resolve(false)
    return this._decide(loop, { choice: 'approve', commit: panel.commit })
  }

  /** Reject what was kept; the next rounds read why. */
  reject = (note: string): Promise<boolean> => {
    const loop = this.shownLoop()
    const commit = loop?.waits?.signOff?.confirmation.commit
    if (!loop || !commit) return Promise.resolve(false)
    const words = note.trim()
    return this._decide(loop, { choice: 'reject', commit, ...(words ? { note: words } : {}) })
  }

  private _decide(
    loop: GoalLoopView,
    decision: { choice: 'approve' | 'reject'; commit: string; note?: string },
  ): Promise<boolean> {
    return this._act({ kind: 'sign-off', loopId: loop.id, ...decision }, (body) =>
      signOffGoalLoop(loop.id, { ...decision, ...body }),
    )
  }

  /**
   * Note this look, once the one before it was read. It is a mark only: one that
   * fails is left to the next visit.
   */
  noteLooked = async (): Promise<void> => {
    const loopId = this._state.answer?.loop?.id
    if (!loopId || this._lookOf !== loopId) return
    const answers = this._answers
    try {
      const answer = await lookAtGoalLoop(loopId)
      if (answers === this._answers) this._take(answer)
    } catch {
      return
    }
  }

  /** Read a change once; one that failed is read again. */
  readDiff = async (ref: GoalLoopDiffRef): Promise<void> => {
    const key = goalLoopDiffKey(ref)
    const held = this._state.diffs[key]
    if (held && held.state !== 'failed') return
    const put = (state: GoalLoopDiffState) =>
      this._set({ diffs: { ...this._state.diffs, [key]: state } })
    put({ state: 'reading' })
    try {
      put({ state: 'read', diff: await readGoalLoopDiff(this._projectId, ref) })
    } catch (err) {
      put({ state: 'failed', error: extractErrorMessage(err, GOAL_LOOP_COPY.diffFailed) })
    }
  }

  dismissError = (): void => {
    if (this._state.error !== null) this._setError(null)
  }
}

const stores = new WeakMap<object, Map<string, GoalLoopStore>>()

/**
 * The store of a project's loop, made on first use and kept as long as the
 * `session` it is read in, its one connection to a backend: what a person changed
 * and did not save outlives their leaving the Loop tab, and an action still on
 * its way is told of when they come back.
 */
export function goalLoopStoreFor(
  session: object,
  projectId: string,
  client: () => ProcessDecisionClient,
  now: () => number,
): GoalLoopStore {
  const ofSession = stores.get(session) ?? new Map<string, GoalLoopStore>()
  stores.set(session, ofSession)
  const store = ofSession.get(projectId) ?? new GoalLoopStore(projectId, client, now)
  ofSession.set(projectId, store)
  store.serve(client, now)
  return store
}
