import type { ProcessDecisionClient } from 'thefactory-tools/types'
import { extractErrorMessage } from '../api/errorMessage'
import {
  completeGroupSignOff,
  decideGroupSignOff,
  deliverGroupReviewHandoff,
  readGroupSignOff,
  readSignOffAttachment,
  retryGroupSignOff,
  bringInGroupSignOffPushed,
} from '../api/groupSignOffApi'
import { groupReviewHandoffView } from '../utils/groupSignOff'
import {
  GROUP_REVIEW_HANDOFF_TEXT,
  GROUP_SIGN_OFF_COMPLETE_TEXT,
  GROUP_SIGN_OFF_TEXT,
} from '../utils/groupSignOffConstants'
import type {
  GroupReviewHandoffAction,
  GroupSignOffAttachment,
  GroupSignOffData,
  GroupSignOffDecision,
  GroupSignOffState,
} from '../utils/groupSignOffTypes'
import { SIGN_OFF_OUTPUTS_EMPTY, SignOffOutputsStore, without } from './signOffOutputsStore'

const EMPTY: GroupSignOffState = {
  ...SIGN_OFF_OUTPUTS_EMPTY,
  data: undefined,
  acting: undefined,
  actionError: null,
  fetches: {},
}

/**
 * One group run's sign-off, read whole on every update: its outputs as
 * {@link SignOffOutputsStore} keeps them, and the one decision, its retries
 * and its completion.
 */
export class GroupSignOffStore extends SignOffOutputsStore<GroupSignOffData, GroupSignOffState> {
  private readonly _groupRunId: string
  private readonly _client: () => ProcessDecisionClient

  constructor(groupRunId: string, client: () => ProcessDecisionClient) {
    super({ kind: 'group', groupRunId }, EMPTY)
    this._groupRunId = groupRunId
    this._client = client
  }

  protected _readView(): Promise<GroupSignOffData> {
    return readGroupSignOff(this._groupRunId)
  }

  /** A saved edit changes the Slack message the handoff shows, so the view is read again. */
  protected override async _afterSave(): Promise<void> {
    if (this._state.data?.reviewHandoff?.offered) await this.refresh()
  }

  private async _act(
    acting: NonNullable<GroupSignOffState['acting']>,
    send: () => Promise<GroupSignOffData>,
    failed: string,
  ): Promise<boolean> {
    if (this._state.acting) return false
    this._set({ acting, actionError: null })
    this._version += 1
    try {
      this._take(await send())
      return true
    } catch (err) {
      this._set({ actionError: extractErrorMessage(err, failed) })
      await this.refresh()
      return false
    } finally {
      this._set({ acting: undefined })
    }
  }

  decide = (decision: GroupSignOffDecision): Promise<boolean> =>
    decision.choice === 'approve' && this._state.data?.reviewHandoff?.offered
      ? Promise.resolve(false)
      : this._act(
          decision.choice,
          () => decideGroupSignOff(this._groupRunId, { ...decision, decidedVia: this._client() }),
          GROUP_SIGN_OFF_TEXT.decideFailed,
        )

  /** Send or record a manual post only when the current server view allows that action. */
  deliverHandoff = (action: GroupReviewHandoffAction): Promise<boolean> => {
    const { data, drafts, saving, readError } = this._state
    if (
      !data ||
      readError ||
      saving.length ||
      Object.keys(drafts).length ||
      groupReviewHandoffView(data)?.action !== action
    ) {
      return Promise.resolve(false)
    }
    return this._act(
      action,
      () => deliverGroupReviewHandoff(this._groupRunId, action, this._client()),
      GROUP_REVIEW_HANDOFF_TEXT.failed,
    )
  }

  /**
   * Complete, shown at once: the view says it is completing before the answer
   * comes, and goes back to how it was, with why, when it is refused. Sent once
   * however often it is pressed; nothing is sent unless the sign-off offers it.
   */
  complete = async (): Promise<boolean> => {
    const before = this._state.data
    if (
      this._state.acting ||
      !before?.complete ||
      before.complete.completing ||
      before.reviewHandoff?.offered
    )
      return false
    this._set({
      acting: 'complete',
      actionError: null,
      data: { ...before, canDecide: false, complete: { ...before.complete, completing: true } },
    })
    this._version += 1
    try {
      await completeGroupSignOff(this._groupRunId, { decidedVia: this._client() })
      await this.refresh()
      return true
    } catch (err) {
      this._set({
        data: before,
        actionError: extractErrorMessage(err, GROUP_SIGN_OFF_COMPLETE_TEXT.failed),
      })
      await this.refresh()
      return false
    } finally {
      this._set({ acting: undefined })
    }
  }

  retry = (): Promise<boolean> =>
    this._act('retry', () => retryGroupSignOff(this._groupRunId), GROUP_SIGN_OFF_TEXT.retryFailed)

  bringInPushed = (): Promise<boolean> =>
    this._act(
      'bring-in-pushed',
      () => bringInGroupSignOffPushed(this._groupRunId),
      GROUP_SIGN_OFF_TEXT.bringInFailed,
    )

  /** An attachment's bytes, for a client to save. */
  readAttachment = async (attachment: GroupSignOffAttachment): Promise<ArrayBuffer | undefined> => {
    const { evidenceId, downloadPath } = attachment
    if (!downloadPath) return undefined
    this._set({ fetches: { ...this._state.fetches, [evidenceId]: { busy: true } } })
    try {
      const bytes = await readSignOffAttachment(downloadPath)
      this._set({ fetches: without(this._state.fetches, evidenceId) })
      return bytes
    } catch (err) {
      const error = extractErrorMessage(err, GROUP_SIGN_OFF_TEXT.downloadFailed)
      this._set({ fetches: { ...this._state.fetches, [evidenceId]: { busy: false, error } } })
      return undefined
    }
  }
}
