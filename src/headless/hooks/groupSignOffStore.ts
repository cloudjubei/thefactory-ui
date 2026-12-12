import type { ProcessDecisionClient } from 'thefactory-tools/types'
import type { ChatAttachmentFile } from '../api/chatAttachmentUploadTypes'
import { errorStatus, extractErrorMessage } from '../api/errorMessage'
import {
  addGroupRecordingExtra,
  completeGroupSignOff,
  decideGroupSignOff,
  deliverGroupReviewHandoff,
  editGroupRecordingExtra,
  holdGroupSignOffComplete,
  resumeGroupSignOffComplete,
  readGroupSignOff,
  readSignOffAttachment,
  removeGroupRecordingExtra,
  retryGroupSignOff,
  bringInGroupSignOffPushed,
  removeGroupSignOffAttachment,
  saveGroupRecordingLink,
  uploadGroupRecordingFile,
  resolveGroupSignOffLegBase,
} from '../api/groupSignOffApi'
import type { TicketRecording } from '../api/generated'
import type { RawFileUploadOptions } from '../api/rawFileUpload'
import { draftsWithRecordingLink, recordingSaveRewritesDrafts } from '../utils/groupRecording'
import { groupReviewHandoffView, groupSignOffPhase } from '../utils/groupSignOff'
import {
  GROUP_REVIEW_HANDOFF_TEXT,
  GROUP_SIGN_OFF_COMPLETE_TEXT,
  GROUP_SIGN_OFF_READ_RETRY_EVERY_MS,
  GROUP_SIGN_OFF_READ_RETRY_MS,
  GROUP_SIGN_OFF_ATTACHMENT_REMOVE_TEXT,
  GROUP_SIGN_OFF_TEXT,
} from '../utils/groupSignOffConstants'
import type {
  GroupReviewHandoffAction,
  GroupSignOffAttachment,
  GroupSignOffData,
  GroupSignOffDecision,
  GroupSignOffState,
} from '../utils/groupSignOffTypes'
import { loomLinkProblem } from '../utils/runWalkthrough'
import { SIGN_OFF_BASE_STANDING_COPY } from '../utils/signOffBaseStandingConstants'
import { SIGN_OFF_OUTPUTS_EMPTY, SignOffOutputsStore, without } from './signOffOutputsStore'

/** A label is one line. Empty is allowed: the route stores no label. */
function extraLabelProblem(label: string | undefined): string | undefined {
  if (label != null && /[\r\n]/.test(label)) return GROUP_SIGN_OFF_TEXT.recordingExtraLabelLine
  return undefined
}

const EMPTY: GroupSignOffState = {
  ...SIGN_OFF_OUTPUTS_EMPTY,
  data: undefined,
  acting: undefined,
  actionError: null,
  fetches: {},
  recordingBusy: undefined,
  recordingError: null,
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
  private _watchers = 0
  private _readRetry?: ReturnType<typeof setTimeout>
  private _readRetries = 0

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
    this._stopReadRetry()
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

  /**
   * Retry a failed read, waiting longer each time, while a screen shows this
   * sign-off: a failed read withholds the preview, so nothing else would bring
   * it back while the connection stays up. Returns the stop.
   */
  watch = (): (() => void) => {
    this._watchers += 1
    this._retryRead()
    let stopped = false
    return () => {
      if (stopped) return
      stopped = true
      this._watchers -= 1
      if (!this._watchers) this._stopReadRetry()
    }
  }

  protected override _afterRead(): void {
    this._retryRead()
  }

  private _retryRead(): void {
    if (!this._state.readError) {
      this._stopReadRetry()
      return
    }
    if (!this._watchers || this._readRetry) return
    const wait =
      GROUP_SIGN_OFF_READ_RETRY_MS[this._readRetries] ?? GROUP_SIGN_OFF_READ_RETRY_EVERY_MS
    this._readRetries += 1
    this._readRetry = setTimeout(() => {
      this._readRetry = undefined
      void this.refresh()
    }, wait)
  }

  private _stopReadRetry(): void {
    clearTimeout(this._readRetry)
    this._readRetry = undefined
    this._readRetries = 0
  }

  protected override _canWriteOutput(): boolean {
    return !this._handoffActing()
  }

  private _handoffActing(): boolean {
    const { acting } = this._state
    return acting === 'send' || acting === 'confirm-manual' || acting === 'resume-tracking'
  }

  /** Even a lost edit or rewrite response may mean the Slack draft changed. */
  protected override async _afterOutputWrite(status?: number): Promise<void> {
    if (this._state.data?.reviewHandoff?.offered) {
      this._version += 1
      await this.refresh()
    } else {
      await super._afterOutputWrite(status)
    }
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

  /**
   * Send, record the person's own post (with its message link, when given), or
   * resume tracking, only as the current server view allows.
   */
  deliverHandoff = async (action: GroupReviewHandoffAction, link?: string): Promise<boolean> => {
    const { acting, data, drafts, saving, rewriting, recordingBusy } = this._state
    const shown = data ? groupReviewHandoffView(data, this._state) : undefined
    if (
      acting ||
      !data ||
      recordingBusy ||
      saving.length ||
      rewriting.length ||
      Object.keys(drafts).length ||
      !(action === 'confirm-manual' ? shown?.ownPost : shown?.action === action)
    ) {
      return false
    }
    const permalink = action === 'confirm-manual' ? link?.trim() || undefined : undefined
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
      const next = await deliverGroupReviewHandoff(
        this._groupRunId,
        wireAction,
        this._client(),
        ...(permalink ? ([permalink] as const) : ([] as const)),
      )
      this._version += 1
      this._take(next)
      return Boolean(next.reviewHandoff?.review)
    } catch (err) {
      if (action === 'confirm-manual' && errorStatus(err) === 400) {
        this._set({ actionError: extractErrorMessage(err, GROUP_REVIEW_HANDOFF_TEXT.failed) })
        await this.refresh()
        return Boolean(this._state.data?.reviewHandoff?.review)
      }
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
   * comes, and goes back to how it was, with why, when it is refused. On a run
   * awaiting review it takes the review over, which the view sets aside at
   * once. Sent once however often it is pressed; nothing is sent unless the
   * sign-off offers it.
   */
  complete = async (): Promise<boolean> => {
    const before = this._state.data
    const takesOver = before?.reviewHandoff?.review?.status === 'awaiting-review'
    if (
      this._state.acting ||
      !before?.complete ||
      before.complete.completing ||
      before.complete.unpublished?.length ||
      (before.reviewHandoff?.offered && !takesOver)
    ) {
      return false
    }
    const { reviewHandoff, ...rest } = before
    return this._optimistic(
      'complete',
      {
        ...rest,
        ...(reviewHandoff && !takesOver ? { reviewHandoff } : {}),
        canDecide: false,
        complete: { ...before.complete, completing: true },
      },
      () => completeGroupSignOff(this._groupRunId, { decidedVia: this._client() }),
      GROUP_SIGN_OFF_COMPLETE_TEXT.failed,
    )
  }

  /**
   * Hold the final steps of a Complete, or resume them, shown at once: the
   * view says held (or not) before the answer comes, and goes back, with why,
   * when it is refused. Sent once however often it is pressed; nothing is sent
   * unless a Complete is under way and stands the other way.
   */
  holdComplete = (): Promise<boolean> => this._setHeld(true)

  resumeComplete = (): Promise<boolean> => this._setHeld(false)

  private async _setHeld(held: boolean): Promise<boolean> {
    const before = this._state.data
    const complete = before?.complete
    if (this._state.acting || !before || !complete?.completing || !!complete.held === held) {
      return false
    }
    const { held: _, ...rest } = complete
    const after = held ? { ...rest, held: true as const } : rest
    return this._optimistic(
      held ? 'hold' : 'resume',
      { ...before, complete: after },
      () =>
        (held ? holdGroupSignOffComplete : resumeGroupSignOffComplete)(this._groupRunId, {
          decidedVia: this._client(),
        }),
      held ? GROUP_SIGN_OFF_COMPLETE_TEXT.holdFailed : GROUP_SIGN_OFF_COMPLETE_TEXT.resumeFailed,
    )
  }

  private async _optimistic(
    acting: NonNullable<GroupSignOffState['acting']>,
    shown: GroupSignOffData,
    send: () => Promise<unknown>,
    failed: string,
  ): Promise<boolean> {
    const before = this._state.data
    this._resumeError = false
    this._set({ acting, actionError: null, data: shown })
    this._version += 1
    try {
      await send()
      await this.refresh()
      return true
    } catch (err) {
      this._set({ data: before, actionError: extractErrorMessage(err, failed) })
      await this.refresh()
      return false
    } finally {
      this._set({ acting: undefined })
    }
  }

  retry = (): Promise<boolean> =>
    this._act('retry', () => retryGroupSignOff(this._groupRunId), GROUP_SIGN_OFF_TEXT.retryFailed)

  /**
   * Bring one repo's base in, shown on its way at once: its row works from the
   * press until the route answers, then shows what the route said. Sent once
   * however often it is pressed; nothing is sent unless the repo offers it.
   */
  resolveBase = async (legId: string): Promise<boolean> => {
    const repo = this._state.data?.repos.find((r) => r.legId === legId)
    if (this._state.acting || !repo?.baseStandingView?.resolve) return false
    this._set({ resolvingBase: legId })
    try {
      return await this._act(
        'resolve-base',
        () => resolveGroupSignOffLegBase(this._groupRunId, legId, this._client()),
        SIGN_OFF_BASE_STANDING_COPY.bringInFailed,
      )
    } finally {
      this._set({ resolvingBase: undefined })
    }
  }

  /**
   * Leave one attachment out of the sign-off — the host drops its citations
   * from the outputs too: off the list and the preview at once, out of every
   * open edit, and each line that still speaks of it flagged; the sign-off
   * shown as the host answers. Refused, it comes back with why, its flags gone
   * and the edits it changed as they were. Sent once however often it is
   * pressed, and only for one the sign-off lists.
   */
  removeAttachment = async (evidenceId: string): Promise<boolean> => {
    const { data } = this._state
    const removing = this._state.removingAttachments ?? []
    const attachment = data?.attachments.find((a) => a.evidenceId === evidenceId)
    if (!data || !attachment || removing.includes(evidenceId)) return false
    const posted = (data.reviewHandoff?.attachments ?? []).filter(
      (f) => f.evidenceId === evidenceId,
    )
    const names = [...new Set([attachment.name, ...posted.map((file) => file.name)])]
    const undo = this.leaveOutFile({ evidenceId, names })
    this._set({ removingAttachments: [...removing, evidenceId], actionError: null })
    this._version += 1
    try {
      this._take(await removeGroupSignOffAttachment(this._groupRunId, evidenceId))
      return true
    } catch (err) {
      undo()
      this._set({
        actionError: extractErrorMessage(err, GROUP_SIGN_OFF_ATTACHMENT_REMOVE_TEXT.failed),
      })
      return false
    } finally {
      this._set({
        removingAttachments: (this._state.removingAttachments ?? []).filter(
          (id) => id !== evidenceId,
        ),
      })
    }
  }

  /**
   * Bring in what was pushed: one repo's, by leg id, or every pushed one —
   * shown working at once on that repo, or all of them — as the person's
   * decision on this app.
   */
  bringInPushed = async (legId?: string): Promise<boolean> => {
    if (this._state.acting) return false
    this._set({ bringingInLeg: legId })
    try {
      return await this._act(
        'bring-in-pushed',
        () =>
          bringInGroupSignOffPushed(this._groupRunId, {
            ...(legId ? { legId } : {}),
            decidedVia: this._client(),
          }),
        GROUP_SIGN_OFF_TEXT.bringInFailed,
      )
    } finally {
      this._set({ bringingInLeg: undefined })
    }
  }

  /**
   * Save the primary link and read the sign-off again. While the sign-off is
   * still open, an unsaved draft keeps its surrounding text and only its loom
   * block changes. Nothing is posted and the decision is not taken. A failure
   * leaves the draft, the decision and the last read as they were.
   */
  saveRecordingLink = async (url: string): Promise<boolean> => {
    const trimmed = url.trim()
    if (!trimmed || this._state.recordingBusy || this._handoffActing()) return false
    const problem = loomLinkProblem(trimmed)
    if (problem) {
      this._set({ recordingError: problem })
      return false
    }
    const before = this._state.data
    this._set({ recordingBusy: 'link', recordingError: null })
    try {
      const saved = await saveGroupRecordingLink(this._groupRunId, trimmed)
      // Discard any read that began before the managed Loom block was updated.
      this._version += 1
      if (before && recordingSaveRewritesDrafts(before)) {
        this._set({ drafts: draftsWithRecordingLink(this._state.drafts, saved) })
      }
      if (this._state.data) this._set({ data: { ...this._state.data, recording: saved } })
      await this.refresh()
      return true
    } catch (err) {
      this._set({
        recordingError: extractErrorMessage(err, GROUP_SIGN_OFF_TEXT.recordingLinkFailed),
      })
      // A lost save response does not prove the server kept the old preview.
      if (this._state.data?.reviewHandoff?.offered) {
        this._version += 1
        await this.refresh()
      }
      return false
    } finally {
      this._set({ recordingBusy: undefined })
    }
  }

  /**
   * Add, edit or remove one extra, then read the sign-off again. The list
   * painted is the recording the route returned, never an order guessed
   * ahead of it. A second save while one is in flight is ignored. A refusal
   * shows the error and leaves the last good read. While the sign-off is
   * still open, an unsaved draft keeps its surrounding text and only its
   * loom block changes. Nothing is posted and the decision is not taken.
   */
  private _saveExtra = async (
    send: () => Promise<TicketRecording>,
    failed: string,
  ): Promise<boolean> => {
    if (this._state.recordingBusy) return false
    const before = this._state.data
    this._set({ recordingBusy: 'extra', recordingError: null })
    try {
      const saved = await send()
      if (before && recordingSaveRewritesDrafts(before)) {
        this._set({ drafts: draftsWithRecordingLink(this._state.drafts, saved) })
      }
      if (this._state.data) this._set({ data: { ...this._state.data, recording: saved } })
      await this.refresh()
      return true
    } catch (err) {
      this._set({
        recordingError: extractErrorMessage(err, failed),
      })
      return false
    } finally {
      this._set({ recordingBusy: undefined })
    }
  }

  addRecordingExtra = async (url: string, label?: string): Promise<boolean> => {
    if (this._state.recordingBusy) return false
    const trimmed = url.trim()
    if (!trimmed) return false
    const problem = loomLinkProblem(trimmed)
    if (problem) {
      this._set({ recordingError: problem })
      return false
    }
    const labelProblem = extraLabelProblem(label)
    if (labelProblem) {
      this._set({ recordingError: labelProblem })
      return false
    }
    const trimmedLabel = label?.trim()
    const body = trimmedLabel ? { url: trimmed, label: trimmedLabel } : { url: trimmed }
    return this._saveExtra(
      () => addGroupRecordingExtra(this._groupRunId, body),
      GROUP_SIGN_OFF_TEXT.recordingExtraFailed,
    )
  }

  editRecordingExtra = async (id: string, url: string, label?: string): Promise<boolean> => {
    if (this._state.recordingBusy) return false
    const trimmed = url.trim()
    if (!id || !trimmed) return false
    const problem = loomLinkProblem(trimmed)
    if (problem) {
      this._set({ recordingError: problem })
      return false
    }
    const labelProblem = extraLabelProblem(label)
    if (labelProblem) {
      this._set({ recordingError: labelProblem })
      return false
    }
    return this._saveExtra(
      () =>
        editGroupRecordingExtra(this._groupRunId, id, { url: trimmed, label: label?.trim() ?? '' }),
      GROUP_SIGN_OFF_TEXT.recordingExtraFailed,
    )
  }

  removeRecordingExtra = (id: string): Promise<boolean> => {
    if (!id || this._state.recordingBusy) return Promise.resolve(false)
    return this._saveExtra(
      () => removeGroupRecordingExtra(this._groupRunId, id),
      GROUP_SIGN_OFF_TEXT.recordingExtraRemoveFailed,
    )
  }

  /**
   * Upload a video onto the ticket's report. It does not rewrite a Slack
   * draft, post, or decide. A failure leaves the draft and the decision as
   * they were.
   */
  uploadRecording = async (
    file: ChatAttachmentFile,
    options: RawFileUploadOptions,
  ): Promise<boolean> => {
    if (this._state.recordingBusy) return false
    this._set({ recordingBusy: 'file', recordingError: null })
    try {
      const saved = await uploadGroupRecordingFile(this._groupRunId, file, options)
      if (this._state.data) this._set({ data: { ...this._state.data, recording: saved } })
      await this.refresh()
      return true
    } catch (err) {
      this._set({
        recordingError: extractErrorMessage(err, GROUP_SIGN_OFF_TEXT.recordingUploadFailed),
      })
      return false
    } finally {
      this._set({ recordingBusy: undefined })
    }
  }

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
