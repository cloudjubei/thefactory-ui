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
import { applyGoalLoopAction, sameGoalLoopAction } from '../utils/goalLoopActions'
import {
  goalLoopCanStop,
  goalLoopDiffKey,
  goalSignOffPanel,
  goalSignOffReady,
} from '../utils/goalLoopView'
import { GOAL_LOOP_COPY } from '../utils/goalLoopViewConstants'
import type {
  GoalLoopAction,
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
 * twice. An answer that arrives while an action is on its way may be newer than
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

  private _set(patch: Partial<GoalLoopState>): void {
    this._state = { ...this._state, ...patch }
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
    })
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
      if (at !== this._answers) return
      this._take(answer)
      this._set({ error: null })
    } catch (err) {
      if (at !== this._answers) return
      this._set({ loaded: true, error: extractErrorMessage(err, GOAL_LOOP_COPY.loadFailed) })
    }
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
    send: (decided: { decidedVia: ProcessDecisionClient }) => Promise<GoalLoopAnswer>,
  ): Promise<boolean> {
    if (this._state.pending.some((a) => sameGoalLoopAction(a, action))) return false
    this._set({ pending: [...this._state.pending, action], error: null })
    const answers = this._answers
    const others = () => this._state.pending.filter((a) => a !== action)
    try {
      await this._settle(answers, await send({ decidedVia: this._client() }))
      this._set({ pending: others() })
      return true
    } catch (err) {
      this._set({
        pending: others(),
        error: extractErrorMessage(err, GOAL_LOOP_COPY.actionFailed),
      })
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

  /** Start a loop, once at a time; a start without a goal or a budget is not sent. */
  start = async ({ goalId, spendCapUsd, agent }: GoalLoopStart): Promise<boolean> => {
    if (this._state.starting || !goalId || !(spendCapUsd > 0)) return false
    this._set({ starting: true, error: null })
    const answers = this._answers
    try {
      await this._settle(
        answers,
        await startGoalLoop({ ...agent, goalId, spendCapUsd, decidedVia: this._client() }),
      )
      this._set({ starting: false, choosing: false })
      return true
    } catch (err) {
      this._set({
        starting: false,
        error: extractErrorMessage(err, GOAL_LOOP_COPY.actionFailed),
      })
      return false
    }
  }

  /** “New loop” under one that reached its target: its page gives way to the start. */
  chooseNew = (): void => {
    if (this.shownLoop()?.state === 'reached') this._set({ choosing: true })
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

  /** Note this look. It is a mark only: one that fails is left to the next visit. */
  noteLooked = async (): Promise<void> => {
    const loopId = this._state.answer?.loop?.id
    if (!loopId) return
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
    if (this._state.error !== null) this._set({ error: null })
  }
}
