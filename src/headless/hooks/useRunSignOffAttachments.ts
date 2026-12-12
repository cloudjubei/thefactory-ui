import { useEffect, useMemo, useSyncExternalStore } from 'react'

import { useAuth } from '../api/AuthContext'
import type { GroupSignOffAttachment, SignOffOutputsLeaveOut } from '../utils/groupSignOffTypes'
import { runSignOffAttachmentsView } from '../utils/runSignOffAttachments'
import type { RunSignOffAttachmentsView } from '../utils/runSignOffAttachmentsTypes'
import { RunSignOffAttachmentsStore } from './runSignOffAttachmentsStore'

export type UseRunSignOffAttachments = RunSignOffAttachmentsView & {
  readError: string | null
  actionError: string | null
  /** Leave one out of the sign-off, by evidence id: gone at once, back with why when refused. */
  remove: (evidenceId: string) => Promise<boolean>
  readAttachment: (attachment: GroupSignOffAttachment) => Promise<ArrayBuffer | undefined>
}

const NO_SUBSCRIBE = () => () => undefined
const NO_STATE = () => undefined
const NO_REMOVE = async () => false
const NO_READ = async () => undefined

/**
 * A run's sign-off attachments, read again whenever `revision` moves on — what
 * its pull request and Slack post attach, each with Remove while the run goes
 * on. Pass no run to read nothing.
 */
export function useRunSignOffAttachments(
  runId: string | undefined,
  nameOf: (projectId: string) => string,
  revision?: string | number,
  outputs?: SignOffOutputsLeaveOut,
): UseRunSignOffAttachments {
  const { token } = useAuth()
  const store = useMemo(() => (runId ? new RunSignOffAttachmentsStore(runId) : undefined), [runId])
  const state = useSyncExternalStore(
    store?.subscribe ?? NO_SUBSCRIBE,
    store?.getState ?? NO_STATE,
    store?.getState ?? NO_STATE,
  )

  useEffect(() => {
    if (token && store) void store.refresh()
  }, [token, store, revision])

  return useMemo(
    () => ({
      ...(state ? runSignOffAttachmentsView(state, nameOf) : { rows: [], canRemove: false }),
      readError: state?.readError ?? null,
      actionError: state?.actionError ?? null,
      remove: store ? (evidenceId: string) => store.remove(evidenceId, outputs) : NO_REMOVE,
      readAttachment: store?.readAttachment ?? NO_READ,
    }),
    [state, store, nameOf, outputs],
  )
}
