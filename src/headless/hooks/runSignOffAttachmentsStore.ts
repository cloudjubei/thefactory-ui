import { extractErrorMessage } from '../api/errorMessage'
import { readSignOffAttachment } from '../api/groupSignOffApi'
import {
  readRunSignOffAttachments,
  removeRunSignOffAttachment,
} from '../api/runSignOffAttachmentsApi'
import {
  GROUP_SIGN_OFF_ATTACHMENT_REMOVE_TEXT,
  GROUP_SIGN_OFF_TEXT,
} from '../utils/groupSignOffConstants'
import type { GroupSignOffAttachment } from '../utils/groupSignOffTypes'
import { RUN_SIGN_OFF_ATTACHMENTS_TEXT } from '../utils/runSignOffAttachmentsConstants'
import type { RunSignOffAttachmentsState } from '../utils/runSignOffAttachmentsTypes'

const EMPTY: RunSignOffAttachmentsState = {
  data: undefined,
  readError: null,
  actionError: null,
  removing: [],
  fetches: {},
}

/**
 * A run's sign-off attachments: read, one removed — gone at once, read again
 * once the host answers, back with why when refused — and a file fetched for
 * its download.
 */
export class RunSignOffAttachmentsStore {
  private _state: RunSignOffAttachmentsState = EMPTY
  private readonly _listeners = new Set<() => void>()
  private readonly _runId: string

  constructor(runId: string) {
    this._runId = runId
  }

  subscribe = (listener: () => void): (() => void) => {
    this._listeners.add(listener)
    return () => this._listeners.delete(listener)
  }

  getState = (): RunSignOffAttachmentsState => this._state

  private _set(patch: Partial<RunSignOffAttachmentsState>): void {
    this._state = { ...this._state, ...patch }
    for (const listener of this._listeners) listener()
  }

  refresh = async (): Promise<void> => {
    try {
      this._set({ data: await readRunSignOffAttachments(this._runId), readError: null })
    } catch (err) {
      this._set({ readError: extractErrorMessage(err, RUN_SIGN_OFF_ATTACHMENTS_TEXT.readFailed) })
    }
  }

  /** Leave one out of the sign-off. Sent once however often it is pressed; only for one listed while the run goes on. */
  remove = async (evidenceId: string): Promise<boolean> => {
    const { data, removing } = this._state
    const listed = data?.attachments.some((a) => a.evidenceId === evidenceId)
    if (!data?.canRemove || !listed || removing.includes(evidenceId)) return false
    this._set({ removing: [...removing, evidenceId], actionError: null })
    try {
      await removeRunSignOffAttachment(this._runId, evidenceId)
      await this.refresh()
      return true
    } catch (err) {
      this._set({
        actionError: extractErrorMessage(err, GROUP_SIGN_OFF_ATTACHMENT_REMOVE_TEXT.failed),
      })
      return false
    } finally {
      this._set({ removing: this._state.removing.filter((id) => id !== evidenceId) })
    }
  }

  readAttachment = async (attachment: GroupSignOffAttachment): Promise<ArrayBuffer | undefined> => {
    const { evidenceId, downloadPath } = attachment
    if (!downloadPath) return undefined
    this._set({ fetches: { ...this._state.fetches, [evidenceId]: { busy: true } } })
    try {
      const bytes = await readSignOffAttachment(downloadPath)
      const { [evidenceId]: _done, ...rest } = this._state.fetches
      this._set({ fetches: rest })
      return bytes
    } catch (err) {
      const error = extractErrorMessage(err, GROUP_SIGN_OFF_TEXT.downloadFailed)
      this._set({ fetches: { ...this._state.fetches, [evidenceId]: { busy: false, error } } })
      return undefined
    }
  }
}
