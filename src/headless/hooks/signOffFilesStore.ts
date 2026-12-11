import type { ChatAttachmentFile } from '../api/chatAttachmentUploadTypes'
import { extractErrorMessage } from '../api/errorMessage'
import type { RawFileUploadOptions } from '../api/rawFileUpload'
import { addSignOffFile } from '../api/signOffFileApi'
import { SIGN_OFF_FILE_TEXT } from '../utils/signOffFileConstants'
import type {
  SignOffFile,
  SignOffFileProof,
  SignOffFileTarget,
  SignOffFilesState,
} from '../utils/signOffFileTypes'

type FileSender = () => Omit<RawFileUploadOptions, 'onProgress'>

const EMPTY: SignOffFilesState = { adding: null, error: null, added: [] }

/**
 * The files a person adds at one sign-off: one on its way at a time, said at
 * once by name, then listed as added — or why it was not.
 */
export class SignOffFilesStore {
  private _state: SignOffFilesState = EMPTY
  private readonly _listeners = new Set<() => void>()
  private readonly _fileSender: FileSender

  constructor(fileSender: FileSender) {
    this._fileSender = fileSender
  }

  subscribe = (listener: () => void): (() => void) => {
    this._listeners.add(listener)
    return () => this._listeners.delete(listener)
  }

  getState = (): SignOffFilesState => this._state

  private _set(patch: Partial<SignOffFilesState>): void {
    this._state = { ...this._state, ...patch }
    for (const listener of this._listeners) listener()
  }

  /** Add one file, filed as the person's with what it proves: the item it was filed as, or nothing when it was not. */
  add = async (
    target: SignOffFileTarget,
    file: ChatAttachmentFile,
    proof?: SignOffFileProof,
  ): Promise<SignOffFile | undefined> => {
    if (this._state.adding !== null) {
      this._set({ error: SIGN_OFF_FILE_TEXT.busy })
      return undefined
    }
    this._set({ adding: file.name, error: null })
    try {
      const sender = this._fileSender()
      const added = await (proof
        ? addSignOffFile(target, file, sender, proof)
        : addSignOffFile(target, file, sender))
      this._set({ adding: null, added: [...this._state.added, added] })
      return added
    } catch (err) {
      this._set({ adding: null, error: extractErrorMessage(err, SIGN_OFF_FILE_TEXT.failed) })
      return undefined
    }
  }
}
