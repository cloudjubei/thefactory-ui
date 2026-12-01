import { errorStatus, extractErrorMessage } from '../api/errorMessage'
import { saveSlackThreadToKnowledge } from '../api/slackThreadKnowledgeApi'
import { SLACK_THREAD_KNOWLEDGE_TEXT } from '../utils/colleagueReviewSourceConstants'
import { slackThreadKnowledgeBody } from '../utils/slackThreadKnowledge'
import type { SlackThreadKnowledgeState, SlackThreadSave } from '../utils/slackThreadKnowledgeTypes'

/**
 * Bringing a group's Slack threads into knowledge: a save shows as on its
 * way at once, one at a time however often it is pressed; what it became
 * stays until the next one, and a refusal says why, its status kept.
 */
export class SlackThreadKnowledgeStore {
  private _state: SlackThreadKnowledgeState = {}
  private readonly _listeners = new Set<() => void>()
  private readonly _groupId: string

  constructor(groupId: string) {
    this._groupId = groupId
  }

  subscribe = (listener: () => void): (() => void) => {
    this._listeners.add(listener)
    return () => {
      this._listeners.delete(listener)
    }
  }

  getState = (): SlackThreadKnowledgeState => this._state

  private _set(next: SlackThreadKnowledgeState): void {
    this._state = next
    for (const listener of this._listeners) listener()
  }

  /** Save a thread; answers whether it went through. A press while one is on its way sends nothing. */
  save = async (save: SlackThreadSave): Promise<boolean> => {
    if (this._state.saving) return false
    const { saved } = this._state
    this._set({ ...(saved ? { saved } : {}), saving: save.action })
    try {
      const answer = await saveSlackThreadToKnowledge(this._groupId, slackThreadKnowledgeBody(save))
      this._set({ saved: answer })
      return true
    } catch (err) {
      const status = errorStatus(err)
      this._set({
        ...(saved ? { saved } : {}),
        failure: {
          ...(status !== undefined ? { status } : {}),
          message: extractErrorMessage(err, SLACK_THREAD_KNOWLEDGE_TEXT.failed),
        },
      })
      return false
    }
  }
}
