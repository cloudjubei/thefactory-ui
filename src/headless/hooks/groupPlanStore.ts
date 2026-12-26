import type { ProcessDecisionClient } from 'thefactory-tools/types'

import { extractErrorMessage } from '../api/errorMessage'
import {
  readGroupPlan,
  readGroupPlanRun,
  removeGroupPlanLeg,
  replanGroupPlanLeg,
  restoreGroupPlanLeg,
  runApprovedGroupPlanLegs,
  sendGroupPlanDecision,
} from '../api/groupPlanApi'
import { stopMovedOn } from '../api/stopMovedOn'
import { saveStoryPlanAnswer } from '../api/storyPlanApi'
import { withGroupPlanAnswer } from '../utils/groupPlanGate'
import {
  groupPlanLegsKnown,
  withGroupPlanApprovedRun,
  withGroupPlanLegRejected,
  withGroupPlanLegRemoved,
  withGroupPlanLegReplanned,
  withGroupPlanLegRestored,
} from '../utils/groupPlanHold'
import { groupPlanPublishingChoices, groupPlanPublishingWith } from '../utils/groupPlanOrder'
import type { GroupPlanPublishingField } from '../utils/groupPlanOrderTypes'
import { GROUP_PLAN_COPY } from '../utils/groupPlanGateConstants'
import { STORY_PLAN_GATE_COPY } from '../utils/storyPlanGateConstants'
import type { GroupStops } from '../utils/stopKeyTypes'
import type {
  GroupPlanActing,
  GroupPlanAction,
  GroupPlanLegsKnown,
  GroupPlanState,
  GroupPlanView,
} from '../utils/groupPlanGateTypes'

const EMPTY: GroupPlanState = { view: undefined, loaded: false, error: null }

/**
 * A group run's plan at its one gate. A decision, or an action on one story
 * or on the group on hold, shows at once and is taken back when refused, with
 * why; the same one pressed again while it goes is the same press, and
 * another sends nothing. A story's answer shows at once too.
 */
export class GroupPlanStore {
  private _state: GroupPlanState = EMPTY
  private _known: GroupPlanLegsKnown = new Map()
  private _reading: Promise<void> | undefined
  private _sending: { key: string; sending: Promise<boolean> } | undefined
  private readonly _listeners = new Set<() => void>()
  private readonly _groupRunId: string
  private readonly _client: () => ProcessDecisionClient

  constructor(groupRunId: string, client: () => ProcessDecisionClient) {
    this._groupRunId = groupRunId
    this._client = client
  }

  subscribe = (listener: () => void): (() => void) => {
    this._listeners.add(listener)
    return () => this._listeners.delete(listener)
  }

  getState = (): GroupPlanState => this._state

  private _set(patch: Partial<GroupPlanState>): void {
    this._state = { ...this._state, ...patch }
    for (const listener of this._listeners) listener()
  }

  refresh = (): Promise<void> => {
    this._reading ??= Promise.all([
      readGroupPlan(this._groupRunId),
      readGroupPlanRun(this._groupRunId).catch(() => undefined),
    ])
      .then(
        ([view, run]) => this._set({ view, run, loaded: true, error: null }),
        (err: unknown) =>
          this._set({ loaded: true, error: extractErrorMessage(err, GROUP_PLAN_COPY.readFailed) }),
      )
      .finally(() => {
        this._reading = undefined
      })
    return this._reading
  }

  private _once(key: string, start: () => Promise<boolean>): Promise<boolean> {
    if (this._sending) {
      return this._sending.key === key ? this._sending.sending : Promise.resolve(false)
    }
    const sending = start().finally(() => {
      this._sending = undefined
    })
    this._sending = { key, sending }
    return sending
  }

  /** Says why nothing changed; where the plan moved on since, shows it as it is now. */
  private async _refused(err: unknown, fallback: string): Promise<false> {
    const error = extractErrorMessage(err, fallback)
    this._set({ error })
    if (!stopMovedOn(err)) return false
    await this._reading
    await this.refresh()
    this._set({ error })
    return false
  }

  /** The group-wide answer for every story at the gate the person saw it at (`stops`). */
  decide = (
    choice: 'approve' | 'request-changes',
    note: string | undefined,
    stops: GroupStops,
  ): Promise<boolean> =>
    this._once(choice, () => {
      this._set({ deciding: choice, error: null })
      const publishing =
        choice === 'approve'
          ? groupPlanPublishingChoices(this._state.view?.newProjects, this._state.chosen ?? {})
          : []
      return sendGroupPlanDecision(this._groupRunId, {
        choice,
        note,
        decidedVia: this._client(),
        newProjects: publishing,
        stops,
      })
        .then(
          (view) => {
            this._set({ view })
            return true
          },
          (err: unknown) => this._refused(err, GROUP_PLAN_COPY.decideFailed),
        )
        .finally(() => this._set({ deciding: undefined }))
    })

  private _act(
    acting: GroupPlanActing,
    show: (view: GroupPlanView) => GroupPlanView,
    send: () => Promise<GroupPlanView>,
  ): Promise<boolean> {
    return this._once(`${acting.action}:${acting.legId ?? ''}`, async () => {
      const before = this._state.view
      if (!before) return false
      this._known = groupPlanLegsKnown(before, this._known)
      this._set({ view: show(before), acting, error: null })
      try {
        this._set({ view: await send(), acting: undefined })
        return true
      } catch (err) {
        this._set({ view: before, acting: undefined })
        return this._refused(err, GROUP_PLAN_COPY.actionFailed)
      }
    })
  }

  /** Reject one story's plan: the group goes on hold, the other stories keep their gates. */
  reject = (legId: string, note: string | undefined, stops: GroupStops): Promise<boolean> =>
    this._act(
      { action: 'reject', legId },
      (view) => withGroupPlanLegRejected(view, legId),
      () =>
        sendGroupPlanDecision(this._groupRunId, {
          choice: 'reject',
          note,
          decidedVia: this._client(),
          newProjects: [],
          stops,
          legId,
        }),
    )

  /** Plan a story again: one rejected, or one whose followed run is over. */
  replan = (legId: string): Promise<boolean> =>
    this._act(
      { action: 'replan', legId },
      (view) => withGroupPlanLegReplanned(view, legId),
      () => replanGroupPlanLeg(this._groupRunId, legId),
    )

  /** Take a story out of the group, with every story that needs it. */
  remove = (legId: string, stops: GroupStops): Promise<boolean> =>
    this._act(
      { action: 'remove', legId },
      (view) => withGroupPlanLegRemoved(view, legId, Date.now(), this._client()),
      () => removeGroupPlanLeg(this._groupRunId, legId, this._client(), stops),
    )

  /** Bring a removed story back, with every story that left because it needs it. */
  restore = (legId: string): Promise<boolean> =>
    this._act(
      { action: 'restore', legId },
      (view) => withGroupPlanLegRestored(view, legId, this._known),
      () => restoreGroupPlanLeg(this._groupRunId, legId, this._client()),
    )

  /** Start the group on hold now with only its approved stories. */
  runApproved = (stops: GroupStops): Promise<boolean> =>
    this._act(
      { action: 'run-approved' },
      (view) => withGroupPlanApprovedRun(view, Date.now(), this._client()),
      () => runApprovedGroupPlanLegs(this._groupRunId, this._client(), stops),
    )

  /** One action from the gate: on a story, named, or Run approved legs on the group. */
  act = (
    action: GroupPlanAction,
    legId: string | undefined,
    stops: GroupStops,
  ): Promise<boolean> => {
    if (action === 'run-approved') return this.runApproved(stops)
    if (!legId) return Promise.resolve(false)
    if (action === 'reject') return this.reject(legId, undefined, stops)
    if (action === 'restore') return this.restore(legId)
    return action === 'replan' ? this.replan(legId) : this.remove(legId, stops)
  }

  /** Change one publishing choice of a new project the gate shows, at once; it goes with the approval. */
  choose = (projectId: string, field: GroupPlanPublishingField, value: string): void => {
    const planned = this._state.view?.newProjects?.find((p) => p.projectId === projectId)
    if (!planned) return
    const chosen = this._state.chosen ?? {}
    const current = chosen[projectId] ?? {
      visibility: planned.visibility,
      license: planned.license,
      npmAccess: planned.npmAccess,
    }
    this._set({
      chosen: { ...chosen, [projectId]: groupPlanPublishingWith(current, field, value) },
    })
  }

  answer = async (legId: string, questionId: string, answer: string): Promise<boolean> => {
    const before = this._state.view
    const leg = before?.legs.find((l) => l.legId === legId)
    if (!before || !leg) return false
    this._set({ view: withGroupPlanAnswer(before, legId, questionId, answer) })
    try {
      await saveStoryPlanAnswer(leg.projectId, leg.storyId, questionId, answer)
      return true
    } catch {
      const was = leg.plan?.questions.find((q) => q.id === questionId)?.answer
      const current = this._state.view
      if (current) {
        this._set({
          view: {
            ...current,
            legs: current.legs.map((l) =>
              l.legId === legId && l.plan
                ? {
                    ...l,
                    plan: {
                      ...l.plan,
                      questions: l.plan.questions.map((q) => {
                        if (q.id !== questionId) return q
                        const { answer: _dropped, ...rest } = q
                        return was === undefined ? rest : { ...rest, answer: was }
                      }),
                    },
                  }
                : l,
            ),
          },
          error: STORY_PLAN_GATE_COPY.answerFailed,
        })
      }
      return false
    }
  }
}
