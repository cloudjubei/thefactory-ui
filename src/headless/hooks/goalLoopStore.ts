import type { GoalLoopAnswer, GoalLoopView, ProcessDecisionClient } from 'thefactory-tools/types'
import { extractErrorMessage } from '../api/errorMessage'
import {
  goOnGoalLoop,
  lookAtGoalLoop,
  raiseGoalLoopBudget,
  readGoalLoop,
  readGoalLoopDiff,
  reviveGoalLoop,
  signOffGoalLoop,
  startGoalLoop,
  stopGoalLoop,
} from '../api/goalLoopApi'
import {
  applyGoalLoopAction,
  goalLoopActionWaits,
  sameGoalLoopAction,
} from '../utils/goalLoopActions'
import {
  goalLoopCanStop,
  goalLoopDiffKey,
  goalSignOffPanel,
  goalSignOffReady,
} from '../utils/goalLoopView'
import { GOAL_LOOP_COPY } from '../utils/goalLoopViewConstants'
import type {
  GoalLoopAction,
  GoalLoopDecidedBody,
  GoalLoopDiffRef,
  GoalLoopDiffState,
  GoalLoopStart,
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
 */
export class GoalLoopStore {
  private _state: GoalLoopState = EMPTY
  private readonly _listeners = new Set<() => void>()
  private readonly _projectId: string
  private readonly _client: () => ProcessDecisionClient
  private readonly _now: () => number
  private _answers = 0
  private _lookOf: string | undefined
  /** The shown error is a read that failed: the next answer ends it, and nothing else does. */
  private _unread = false
  private _settled: Promise<unknown> = Promise.resolve()

  constructor(
    projectId: string,
    client: () => ProcessDecisionClient,
    now: () => number = Date.now,
  ) {
    this._projectId = projectId
    this._client = client
    this._now = now
  }

  subscribe = (listener: () => void): (() => void) => {
    this._listeners.add(listener)
    return () => this._listeners.delete(listener)
  }

  getState = (): GoalLoopState => this._state

  /** Take a change of the state. What was asked of one loop, its stop or a new one after it, ends with it. */
  private _set(patch: Partial<GoalLoopState>): void {
    const before = this._state.answer?.loop?.id
    this._state = { ...this._state, ...patch }
    const loop = this.shownLoop()
    const same = loop?.id === before ? loop : undefined
    const { stopAsked, choosing } = this._state
    this._state = {
      ...this._state,
      stopAsked: stopAsked && same !== undefined && goalLoopCanStop(same),
      choosing: choosing && same !== undefined && !goalLoopCanStop(same),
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
    this._set({ pending: this._state.pending.filter((a) => a !== action) })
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
  start = async ({ goalId, spendCapUsd, agent }: GoalLoopStart): Promise<boolean> => {
    if (this._state.starting || !goalId || !(spendCapUsd > 0)) return false
    this._setError(null)
    this._set({ starting: true })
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
          ...agent,
          projectId: this._projectId,
          goalId,
          spendCapUsd,
          decidedVia: this._client(),
        }),
      )
      this._set({ starting: false, choosing: false })
      return true
    } catch (err) {
      this._set({ starting: false })
      this._setError(extractErrorMessage(err, GOAL_LOOP_COPY.actionFailed))
      return false
    }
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
