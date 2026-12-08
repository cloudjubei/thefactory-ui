import type { ProcessDecisionClient } from 'thefactory-tools/types'
import { errorStatus, extractErrorMessage } from '../api/errorMessage'
import {
  completeGroupSignOff,
  decideGroupSignOff,
  deliverGroupReviewHandoff,
  readGroupSignOff,
  readSignOffAttachment,
  retryGroupSignOff,
  bringInGroupSignOffPushed,
} from '../api/groupSignOffApi'
import { groupReviewHandoffView, groupSignOffPhase } from '../utils/groupSignOff'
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
  private _handoffRefusal?: string
  private _resumeError = false

  constructor(groupRunId: string, client: () => ProcessDecisionClient) {
    super({ kind: 'group', groupRunId }, EMPTY)
    this._groupRunId = groupRunId
    this._client = client
  }

  protected _readView(): Promise<GroupSignOffData> {
    return readGroupSignOff(this._groupRunId)
  }

  protected override _take(data: GroupSignOffData): void {
    if (data.reviewHandoff?.review && this._resumeError) {
      this._resumeError = false
      this._set({ actionError: null })
    }
    super._take(data)
    const handoff = data.reviewHandoff
    const delivery = handoff?.delivery
    const confirmedRefusal =
      (delivery === 'failed' || delivery === 'manual-only') &&
      this._handoffRefusal !== undefined &&
      handoff?.deliveryDetail === this._handoffRefusal
    if (delivery === 'uncertain') {
      this._handoffRefusal = undefined
      this._set({ handoffRepeatedRefusal: undefined })
    }
    if (
      this._state.handoffUnconfirmed &&
      (handoff?.review ||
        delivery === 'posted' ||
        delivery === 'manual-confirmed' ||
        confirmedRefusal)
    ) {
      this._handoffRefusal = undefined
      this._set({ handoffUnconfirmed: undefined, handoffRepeatedRefusal: undefined })
    }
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
    this._resumeError = false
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
    (this._state.data && groupSignOffPhase(this._state.data) === 'review-handoff') ||
    this._state.handoffUnconfirmed ||
    this._state.data?.reviewHandoff?.delivery === 'uncertain' ||
    (decision.choice === 'approve' && this._state.data?.reviewHandoff?.offered)
      ? Promise.resolve(false)
      : this._act(
          decision.choice,
          () => decideGroupSignOff(this._groupRunId, { ...decision, decidedVia: this._client() }),
          GROUP_SIGN_OFF_TEXT.decideFailed,
        )

  /** Send, confirm a manual post, or resume tracking only as the current server view allows. */
  deliverHandoff = async (action: GroupReviewHandoffAction): Promise<boolean> => {
    const { acting, data, drafts, saving } = this._state
    if (
      acting ||
      !data ||
      saving.length ||
      Object.keys(drafts).length ||
      groupReviewHandoffView(data, this._state)?.action !== action
    ) {
      return false
    }
    // The wire action matches the durable delivery record. The backend checks that
    // record under its handoff lock and skips delivery when resuming the transition.
    const wireAction =
      action === 'resume-tracking'
        ? data.reviewHandoff?.delivery === 'posted'
          ? 'send'
          : 'confirm-manual'
        : action
    this._resumeError = false
    this._set({ acting: action, actionError: null, handoffRepeatedRefusal: undefined })
    this._version += 1
    try {
      const next = await deliverGroupReviewHandoff(this._groupRunId, wireAction, this._client())
      this._version += 1
      this._take(next)
      return Boolean(next.reviewHandoff?.review)
    } catch (err) {
      // A network error or even a 400 can follow a Slack post. Read the durable
      // result; cached readiness is never permission to send another message.
      // The endpoint returns the same detail it records on a definite Slack
      // refusal. A repeated detail may be from the prior attempt, so it can
      // support a warned, deliberate Retry but cannot confirm this rejection.
      const detail =
        action === 'send' && errorStatus(err) === 400 ? extractErrorMessage(err, '') : ''
      this._handoffRefusal =
        detail && detail !== data.reviewHandoff?.deliveryDetail ? detail : undefined
      this._version += 1
      this._set({
        handoffUnconfirmed: true,
        handoffRepeatedRefusal:
          detail &&
          data.reviewHandoff?.delivery === 'failed' &&
          detail === data.reviewHandoff.deliveryDetail
            ? detail
            : undefined,
      })
      await this.refresh()
      const tracking = Boolean(this._state.data?.reviewHandoff?.review)
      if (!tracking && action === 'resume-tracking') {
        this._resumeError = true
        this._set({ actionError: extractErrorMessage(err, GROUP_REVIEW_HANDOFF_TEXT.resumeFailed) })
      }
      return tracking
    } finally {
      this._set({ acting: undefined })
    }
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
    this._resumeError = false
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
