import type { ProcessDecisionClient } from 'thefactory-tools/types'
import type { ChatAttachmentFile } from '../api/chatAttachmentUploadTypes'
import { extractErrorMessage } from '../api/errorMessage'
import {
  addGroupRecordingExtra,
  completeGroupSignOff,
  decideGroupSignOff,
  editGroupRecordingExtra,
  holdGroupSignOffComplete,
  resumeGroupSignOffComplete,
  readGroupSignOff,
  readSignOffAttachment,
  removeGroupRecordingExtra,
  retryGroupSignOff,
  bringInGroupSignOffPushed,
  saveGroupRecordingLink,
  uploadGroupRecordingFile,
} from '../api/groupSignOffApi'
import type { TicketRecording } from '../api/generated'
import type { RawFileUploadOptions } from '../api/rawFileUpload'
import { GROUP_SIGN_OFF_COMPLETE_TEXT, GROUP_SIGN_OFF_TEXT } from '../utils/groupSignOffConstants'
import { draftsWithRecordingLink, recordingSaveRewritesDrafts } from '../utils/groupRecording'
import type {
  GroupSignOffAttachment,
  GroupSignOffData,
  GroupSignOffDecision,
  GroupSignOffState,
} from '../utils/groupSignOffTypes'
import { loomLinkProblem } from '../utils/runWalkthrough'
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

  constructor(groupRunId: string, client: () => ProcessDecisionClient) {
    super({ kind: 'group', groupRunId }, EMPTY)
    this._groupRunId = groupRunId
    this._client = client
  }

  protected _readView(): Promise<GroupSignOffData> {
    return readGroupSignOff(this._groupRunId)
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
    this._act(
      decision.choice,
      () => decideGroupSignOff(this._groupRunId, { ...decision, decidedVia: this._client() }),
      GROUP_SIGN_OFF_TEXT.decideFailed,
    )

  /**
   * Complete, shown at once: the view says it is completing before the answer
   * comes, and goes back to how it was, with why, when it is refused. Sent once
   * however often it is pressed; nothing is sent unless the sign-off offers it.
   */
  complete = async (): Promise<boolean> => {
    const before = this._state.data
    if (this._state.acting || !before?.complete || before.complete.completing) return false
    if (before.complete.unpublished?.length) return false
    return this._optimistic(
      'complete',
      { ...before, canDecide: false, complete: { ...before.complete, completing: true } },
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

  bringInPushed = (): Promise<boolean> =>
    this._act(
      'bring-in-pushed',
      () => bringInGroupSignOffPushed(this._groupRunId),
      GROUP_SIGN_OFF_TEXT.bringInFailed,
    )

  /**
   * Save the primary link and read the sign-off again. While the sign-off is
   * still open, an unsaved draft keeps its surrounding text and only its loom
   * block changes. Nothing is posted and the decision is not taken. A failure
   * leaves the draft, the decision and the last read as they were.
   */
  saveRecordingLink = async (url: string): Promise<boolean> => {
    const trimmed = url.trim()
    if (!trimmed || this._state.recordingBusy) return false
    const problem = loomLinkProblem(trimmed)
    if (problem) {
      this._set({ recordingError: problem })
      return false
    }
    const before = this._state.data
    this._set({ recordingBusy: 'link', recordingError: null })
    try {
      const saved = await saveGroupRecordingLink(this._groupRunId, trimmed)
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
