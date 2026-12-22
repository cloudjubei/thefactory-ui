import { extractErrorMessage } from '../api/errorMessage'
import { readStoryPlan, saveStoryPlanAnswer, saveStoryPlanBuiltKeep } from '../api/storyPlanApi'
import { withPlanBuiltKeep, withPlanQuestionAnswer } from '../utils/storyPlanGate'
import { STORY_PLAN_GATE_COPY } from '../utils/storyPlanGateConstants'
import type { StoryPlanState } from '../utils/storyPlanGateTypes'

const EMPTY: StoryPlanState = { reading: undefined, loaded: false, error: null, answering: {} }

/**
 * One story's plan draft at its gate. An answer shows at once and rolls back
 * when the host refuses it; the same answer pressed again while it saves is
 * the same press.
 */
export class StoryPlanStore {
  private _state: StoryPlanState = EMPTY
  private _reading: Promise<void> | undefined
  private readonly _answers = new Map<string, { answer: string; saving: Promise<boolean> }>()
  private readonly _keeps = new Map<string, Promise<boolean>>()
  private readonly _listeners = new Set<() => void>()
  private readonly _projectId: string
  private readonly _storyId: string

  constructor(projectId: string, storyId: string) {
    this._projectId = projectId
    this._storyId = storyId
  }

  subscribe = (listener: () => void): (() => void) => {
    this._listeners.add(listener)
    return () => this._listeners.delete(listener)
  }

  getState = (): StoryPlanState => this._state

  private _set(patch: Partial<StoryPlanState>): void {
    this._state = { ...this._state, ...patch }
    for (const listener of this._listeners) listener()
  }

  refresh = (): Promise<void> => {
    this._reading ??= readStoryPlan(this._projectId, this._storyId)
      .then(
        (reading) => this._set({ reading, loaded: true, error: null }),
        (err: unknown) =>
          this._set({
            loaded: true,
            error: extractErrorMessage(err, STORY_PLAN_GATE_COPY.readFailed),
          }),
      )
      .finally(() => {
        this._reading = undefined
      })
    return this._reading
  }

  answer = (questionId: string, answer: string): Promise<boolean> => {
    const pending = this._answers.get(questionId)
    if (pending?.answer === answer) return pending.saving
    const before = this._state.reading
    if (!before) return Promise.resolve(false)
    this._set({
      reading: withPlanQuestionAnswer(before, questionId, answer),
      error: null,
      answering: { ...this._state.answering, [questionId]: answer },
    })
    const saving = saveStoryPlanAnswer(this._projectId, this._storyId, questionId, answer)
      .then(
        (reading) => {
          if (this._answers.get(questionId)?.saving !== saving) return true
          this._set({ reading })
          return true
        },
        () => {
          if (this._answers.get(questionId)?.saving !== saving) return false
          const current = this._state.reading
          const was = before.view.questions.find((q) => q.id === questionId)?.answer
          this._set({
            reading: current
              ? {
                  ...current,
                  view: {
                    ...current.view,
                    questions: current.view.questions.map((q) => {
                      if (q.id !== questionId) return q
                      const { answer: _dropped, ...rest } = q
                      return was === undefined ? rest : { ...rest, answer: was }
                    }),
                  },
                }
              : current,
            error: STORY_PLAN_GATE_COPY.answerFailed,
          })
          return false
        },
      )
      .finally(() => {
        if (this._answers.get(questionId)?.saving !== saving) return
        this._answers.delete(questionId)
        const { [questionId]: _done, ...answering } = this._state.answering
        this._set({ answering })
      })
    this._answers.set(questionId, { answer, saving })
    return saving
  }

  /**
   * Keep a feature found already built, or drop it again: shown at once, put
   * back with why when the host refuses it; the newest pick per feature wins.
   */
  keepBuilt = (featureId: string, keep: boolean): Promise<boolean> => {
    const before = this._state.reading
    if (!before) return Promise.resolve(false)
    const was = before.view.built?.find((b) => b.featureId === featureId)?.keep === true
    this._set({ reading: withPlanBuiltKeep(before, featureId, keep), error: null })
    const saving = saveStoryPlanBuiltKeep(this._projectId, this._storyId, featureId, keep).then(
      (reading) => {
        if (this._keeps.get(featureId) !== saving) return true
        this._set({ reading })
        return true
      },
      () => {
        if (this._keeps.get(featureId) !== saving) return false
        const current = this._state.reading
        this._set({
          reading: current ? withPlanBuiltKeep(current, featureId, was) : current,
          error: STORY_PLAN_GATE_COPY.keepFailed,
        })
        return false
      },
    )
    this._keeps.set(featureId, saving)
    void saving.finally(() => {
      if (this._keeps.get(featureId) === saving) this._keeps.delete(featureId)
    })
    return saving
  }
}
