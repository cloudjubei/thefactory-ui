import type { ProcessDecisionClient } from 'thefactory-tools/types'

import { extractErrorMessage } from '../api/errorMessage'
import { readGroupPlan, readGroupPlanRun, sendGroupPlanDecision } from '../api/groupPlanApi'
import { saveStoryPlanAnswer } from '../api/storyPlanApi'
import { withGroupPlanAnswer } from '../utils/groupPlanGate'
import { groupPlanPublishingChoices, groupPlanPublishingWith } from '../utils/groupPlanOrder'
import type { GroupPlanPublishingField } from '../utils/groupPlanOrderTypes'
import { GROUP_PLAN_COPY } from '../utils/groupPlanGateConstants'
import { STORY_PLAN_GATE_COPY } from '../utils/storyPlanGateConstants'
import type { GroupPlanState } from '../utils/groupPlanGateTypes'

const EMPTY: GroupPlanState = { view: undefined, loaded: false, error: null }

/**
 * A group run's plan at its one gate. A decision shows at once and is taken
 * back when refused; the same one pressed again while it goes is the same
 * press, and another sends nothing. A story's answer shows at once too.
 */
export class GroupPlanStore {
  private _state: GroupPlanState = EMPTY
  private _reading: Promise<void> | undefined
  private _deciding: { choice: string; sending: Promise<boolean> } | undefined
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

  decide = (choice: 'approve' | 'request-changes' | 'reject', note?: string): Promise<boolean> => {
    if (this._deciding) {
      return this._deciding.choice === choice ? this._deciding.sending : Promise.resolve(false)
    }
    this._set({ deciding: choice, error: null })
    const publishing =
      choice === 'approve'
        ? groupPlanPublishingChoices(this._state.view?.newProjects, this._state.chosen ?? {})
        : []
    const sending = sendGroupPlanDecision(
      this._groupRunId,
      choice,
      note,
      this._client(),
      publishing,
    )
      .then(
        (view) => {
          this._set({ view })
          return true
        },
        () => {
          this._set({ error: GROUP_PLAN_COPY.decideFailed })
          return false
        },
      )
      .finally(() => {
        this._deciding = undefined
        this._set({ deciding: undefined })
      })
    this._deciding = { choice, sending }
    return sending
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
