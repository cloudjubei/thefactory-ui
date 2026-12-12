import type { SignOffOutputCitedFile, SignOffOutputTestDetail } from 'thefactory-tools/types'
import { errorStatus, extractErrorMessage, isTimedOut } from '../api/errorMessage'
import { readSignOffOutput, rewriteSignOffOutput, saveSignOffOutput } from '../api/signOffOutputApi'
import {
  settleSignOffDrafts,
  signOffOutputProblem,
  signOffOutputsLeftOutUndone,
  signOffOutputsWithFileLeftOut,
  signOffSectionKey,
} from '../utils/groupSignOff'
import { GROUP_SIGN_OFF_TEXT, SIGN_OFF_OUTPUT_TEXT } from '../utils/groupSignOffConstants'
import type {
  SignOffOutputDocument,
  SignOffOutputDraft,
  SignOffOutputsData,
  SignOffOutputsState,
} from '../utils/groupSignOffTypes'
import type { ProcessDeliveryTarget } from '../utils/processDeliveryTypes'

/** Nothing read yet, nothing held. */
export const SIGN_OFF_OUTPUTS_EMPTY: SignOffOutputsState = {
  data: undefined,
  readError: null,
  documents: {},
  documentErrors: {},
  drafts: {},
  saving: [],
  testDetails: {},
  rewriting: [],
  rewriteErrors: {},
}

export const without = <T>(map: Readonly<Record<string, T>>, key: string): Record<string, T> => {
  const { [key]: _gone, ...rest } = map
  return rest
}

const sectionsOf = (data: SignOffOutputsData | undefined) =>
  (data?.outputs ?? []).flatMap((output) =>
    output.sections.map((section) => ({
      key: signOffSectionKey(output.label, section.projectId),
      evidenceId: section.evidenceId,
    })),
  )

/** `data` with the section under `key` at its new version, and the test detail it was rewritten at when one was. */
function withVersion<D extends SignOffOutputsData>(
  data: D,
  key: string,
  evidenceId: string,
  testDetail?: SignOffOutputTestDetail,
): D {
  return {
    ...data,
    outputs: data.outputs.map((output) => ({
      ...output,
      sections: output.sections.map((section) =>
        signOffSectionKey(output.label, section.projectId) === key
          ? { ...section, evidenceId, ...(testDetail ? { testDetail } : {}) }
          : section,
      ),
    })),
  }
}

/**
 * A sign-off's outputs — a group run's or a single run's own — read whole on
 * every update: a fill or an edit changes a document's version, so what is on
 * screen follows the view, and an edit in progress is the one thing no read
 * may take away. A rewrite shows the detail picked at once and keeps it once
 * filed; the detail a section shows after a reload is the one its version was
 * rewritten at.
 */
export abstract class SignOffOutputsStore<
  D extends SignOffOutputsData,
  S extends SignOffOutputsState<D>,
> {
  protected _state: S
  private _reading: Promise<void> | undefined
  private _readAgain = false
  /** Moves on with every answer that carries the view: a read begun before it is out of date. */
  protected _version = 0
  /** Versions a read found gone, so a view still naming one is not asked again and again. */
  private readonly _gone = new Set<string>()
  private readonly _listeners = new Set<() => void>()
  protected readonly _target: ProcessDeliveryTarget

  constructor(target: ProcessDeliveryTarget, empty: S) {
    this._target = target
    this._state = empty
  }

  /** The view the outputs are read from. */
  protected abstract _readView(): Promise<D>

  protected _canWriteOutput(): boolean {
    return true
  }

  /** Reconcile after an output write settles. All stores reread on conflicts. */
  protected async _afterOutputWrite(status?: number): Promise<void> {
    if (status === 404 || status === 409) await this.refresh()
  }

  /** What a store does once a read and the reads folded into it settle; nothing unless it says. */
  protected _afterRead(): void {}

  subscribe = (listener: () => void): (() => void) => {
    this._listeners.add(listener)
    return () => this._listeners.delete(listener)
  }

  getState = (): S => this._state

  protected _set(patch: Partial<S>): void {
    this._state = { ...this._state, ...patch }
    for (const listener of this._listeners) listener()
  }

  /** Set what every sign-off's outputs hold; the patch names nothing of `S` beyond them. */
  private _put(patch: Partial<SignOffOutputsState<D>>): void {
    this._set(patch as Partial<S>)
  }

  protected _take(data: D): void {
    this._put({
      data,
      readError: null,
      drafts: settleSignOffDrafts(this._state.drafts, data, this._state.documents),
    })
  }

  /** Read the view. Updates that come during a read fold into one more read after it. */
  refresh = (): Promise<void> => {
    if (this._reading) {
      this._readAgain = true
      return this._reading
    }
    this._reading = this._read().finally(() => {
      this._reading = undefined
    })
    return this._reading
  }

  private async _read(): Promise<void> {
    do {
      this._readAgain = false
      const version = this._version
      try {
        const data = await this._readView()
        if (version === this._version) this._take(data)
        else this._readAgain = true
      } catch (err) {
        if (version === this._version) {
          this._put({
            readError: extractErrorMessage(err, GROUP_SIGN_OFF_TEXT.readFailed),
          })
        }
      }
      if (await this._readDocuments()) this._readAgain = true
    } while (this._readAgain)
    this._afterRead()
  }

  /** Read every document not held yet. Whether one was found superseded, so the view is out of date. */
  private async _readDocuments(): Promise<boolean> {
    const missing = sectionsOf(this._state.data).flatMap(({ key, evidenceId }) =>
      evidenceId && !this._state.documents[evidenceId] ? [{ key, evidenceId }] : [],
    )
    const stale = await Promise.all(
      missing.map(({ key, evidenceId }) => this._readDocument(key, evidenceId)),
    )
    return stale.includes(true)
  }

  private async _readDocument(key: string, evidenceId: string): Promise<boolean> {
    try {
      const filed = await readSignOffOutput(this._target, evidenceId)
      this._put({
        documents: { ...this._state.documents, [evidenceId]: filed },
        documentErrors: without(this._state.documentErrors, key),
      })
      return false
    } catch (err) {
      if (errorStatus(err) === 404 && !this._gone.has(evidenceId)) {
        this._gone.add(evidenceId)
        return true
      }
      this._put({
        documentErrors: {
          ...this._state.documentErrors,
          [key]: extractErrorMessage(err, SIGN_OFF_OUTPUT_TEXT.readFailed),
        },
      })
      return false
    }
  }

  private _setDraft(key: string, draft: SignOffOutputDraft): void {
    this._put({ drafts: { ...this._state.drafts, [key]: draft } })
  }

  startEdit = (key: string): void => {
    if (this._state.drafts[key]) return
    const evidenceId = sectionsOf(this._state.data).find((s) => s.key === key)?.evidenceId
    const filed = evidenceId ? this._state.documents[evidenceId] : undefined
    if (!filed) return
    this._setDraft(key, { text: filed.text, baseEvidenceId: filed.evidenceId })
  }

  changeDraft = (key: string, text: string): void => {
    const draft = this._state.drafts[key]
    if (!draft) return
    const { error: _cleared, ...kept } = draft
    this._setDraft(key, { ...kept, text })
  }

  /**
   * Take a file left out of the sign-off out of every open edit, and flag each
   * line that keeps words after losing it, at once. What it gives back puts the
   * edits it changed and the flags it added back, for a removal the host
   * refused; with nothing read yet, nothing changes.
   */
  leaveOutFile = (file: SignOffOutputCitedFile): (() => void) => {
    const { data } = this._state
    if (!data) return () => undefined
    const before = { drafts: this._state.drafts, attachmentFlags: this._state.attachmentFlags }
    const left = signOffOutputsWithFileLeftOut(data, this._state, file)
    this._put(left)
    return () => this._put(signOffOutputsLeftOutUndone(this._state, left, before))
  }

  cancelEdit = (key: string): void => {
    this._put({ drafts: without(this._state.drafts, key) })
  }

  saveDraft = async (key: string): Promise<boolean> => {
    const draft = this._state.drafts[key]
    if (!draft || this._state.saving.includes(key) || !this._canWriteOutput()) return false
    if (signOffOutputProblem(draft.text) !== undefined) return false
    this._put({ saving: [...this._state.saving, key] })
    this._version += 1
    try {
      const filed = await saveSignOffOutput(this._target, draft.baseEvidenceId, draft.text)
      this._filed(key, filed)
      this._put({
        drafts: without(this._state.drafts, key),
        attachmentFlags: without(this._state.attachmentFlags ?? {}, key),
      })
      await this._afterOutputWrite()
      return true
    } catch (err) {
      await this._saveFailed(key, draft, err)
      return false
    } finally {
      this._put({ saving: this._state.saving.filter((k) => k !== key) })
    }
  }

  /** Show a version just filed under `key`, and the test detail it was rewritten at when it was. */
  private _filed(
    key: string,
    filed: SignOffOutputDocument,
    testDetail?: SignOffOutputTestDetail,
  ): void {
    const { data, documents } = this._state
    this._put({
      ...(data ? { data: withVersion(data, key, filed.evidenceId, testDetail) } : {}),
      documents: { ...documents, [filed.evidenceId]: filed },
    })
  }

  private async _saveFailed(key: string, draft: SignOffOutputDraft, err: unknown): Promise<void> {
    const status = errorStatus(err)
    if (status === 404 || status === 409) {
      this._setDraft(key, { ...draft, notice: status === 404 ? 'changed' : 'closed' })
    } else {
      this._setDraft(key, {
        ...draft,
        error: extractErrorMessage(err, SIGN_OFF_OUTPUT_TEXT.saveFailed),
      })
    }
    await this._afterOutputWrite(status)
  }

  /** Put the person's edit over the version that moved on under it. */
  keepEdit = async (key: string): Promise<boolean> => {
    const draft = this._state.drafts[key]
    const evidenceId = sectionsOf(this._state.data).find((s) => s.key === key)?.evidenceId
    if (!draft || !evidenceId || !this._canWriteOutput()) return false
    const { notice: _answered, ...kept } = draft
    this._setDraft(key, { ...kept, baseEvidenceId: evidenceId })
    return this.saveDraft(key)
  }

  /**
   * Write a section again with its tests at this detail, shown at once: the
   * switch moves before the answer comes, stays at the detail filed, and goes
   * back to the detail its version was written at, with why, when it is
   * refused or takes too long. Nothing is sent for a section not written, one
   * being edited, or one already being rewritten.
   */
  rewrite = async (key: string, testDetail: SignOffOutputTestDetail): Promise<boolean> => {
    const evidenceId = sectionsOf(this._state.data).find((s) => s.key === key)?.evidenceId
    if (
      !evidenceId ||
      this._state.drafts[key] ||
      this._state.rewriting.includes(key) ||
      !this._canWriteOutput()
    ) {
      return false
    }
    this._put({
      testDetails: { ...this._state.testDetails, [key]: testDetail },
      rewriting: [...this._state.rewriting, key],
      rewriteErrors: without(this._state.rewriteErrors, key),
    })
    this._version += 1
    try {
      this._filed(key, await rewriteSignOffOutput(this._target, evidenceId, testDetail), testDetail)
      await this._afterOutputWrite()
      return true
    } catch (err) {
      this._put({
        rewriteErrors: {
          ...this._state.rewriteErrors,
          [key]: isTimedOut(err)
            ? SIGN_OFF_OUTPUT_TEXT.rewriteTimedOut
            : extractErrorMessage(err, SIGN_OFF_OUTPUT_TEXT.rewriteFailed),
        },
      })
      await this._afterOutputWrite(errorStatus(err))
      return false
    } finally {
      this._put({
        testDetails: without(this._state.testDetails, key),
        rewriting: this._state.rewriting.filter((k) => k !== key),
      })
    }
  }
}
