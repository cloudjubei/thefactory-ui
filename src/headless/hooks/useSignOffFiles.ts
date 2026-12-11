import { useMemo, useRef, useSyncExternalStore } from 'react'

import { useApi } from '../api/ApiContext'
import { useAuth } from '../api/AuthContext'
import type { ChatAttachmentFile } from '../api/chatAttachmentUploadTypes'
import type {
  SignOffFile,
  SignOffFileProof,
  SignOffFileTarget,
  SignOffFilesState,
} from '../utils/signOffFileTypes'
import { SignOffFilesStore } from './signOffFilesStore'

export type UseSignOffFiles = SignOffFilesState & {
  /** The item the file was filed as, with what it proves, or nothing when it was not. */
  add: (
    target: SignOffFileTarget,
    file: ChatAttachmentFile,
    proof?: SignOffFileProof,
  ) => Promise<SignOffFile | undefined>
}

/** Files a person adds at a sign-off — a run's, or a group's on a leg — one at a time. */
export function useSignOffFiles(): UseSignOffFiles {
  const { token } = useAuth()
  const { apiBaseUrl, sendFileFromUri } = useApi()
  const sender = useRef({ apiBaseUrl, token, sendFileFromUri })
  sender.current = { apiBaseUrl, token, sendFileFromUri }
  const store = useMemo(() => new SignOffFilesStore(() => sender.current), [])
  const state = useSyncExternalStore(store.subscribe, store.getState, store.getState)
  return useMemo(() => ({ ...state, add: store.add }), [state, store])
}
