import { useCallback, useEffect, useMemo, useRef, useSyncExternalStore } from 'react'
import { useApi } from '../api/ApiContext'
import { useAuth } from '../api/AuthContext'
import type { ChatAttachmentFile } from '../api/chatAttachmentUploadTypes'
import { useProjects } from '../contexts/ProjectsContext'
import { groupSignOffScreen, signOffOutputChips } from '../utils/groupSignOff'
import { GROUP_SIGN_OFF_EVENT } from '../utils/groupSignOffConstants'
import type {
  GroupReviewHandoffAction,
  GroupSignOffAttachment,
  GroupSignOffDecision,
  GroupSignOffScreen,
  GroupSignOffState,
  SignOffOutputActions,
  SignOffOutputChipView,
  SignOffOutputsLeaveOut,
} from '../utils/groupSignOffTypes'
import { GroupSignOffStore } from './groupSignOffStore'

export type UseGroupSignOff = {
  /** What its screens show; undefined until read. */
  screen: GroupSignOffScreen | undefined
  /** Each output's chip, with what opens behind it. */
  outputs: SignOffOutputChipView[]
  outputActions: SignOffOutputActions
  readError: string | null
  actionError: string | null
  acting: GroupSignOffState['acting']
  decide: (decision: GroupSignOffDecision) => Promise<boolean>
  deliverHandoff: (action: GroupReviewHandoffAction) => Promise<boolean>
  /** Complete: shown completing at once, rolled back with why when refused. */
  complete: () => Promise<boolean>
  /** Hold the final steps of a Complete, shown held at once. */
  holdComplete: () => Promise<boolean>
  /** Resume a held Complete, shown going again at once. */
  resumeComplete: () => Promise<boolean>
  retry: () => Promise<boolean>
  /** Bring in what was pushed: one repo's, by leg id, or every pushed one. */
  bringInPushed: (legId?: string) => Promise<boolean>
  /** Bring one repo's base in, by leg id: its row shows it working at once. */
  resolveBase: (legId: string) => Promise<boolean>
  readAttachment: (attachment: GroupSignOffAttachment) => Promise<ArrayBuffer | undefined>
  /** Leave one attachment out of the sign-off, by evidence id — its citations dropped too: off the list and the preview at once, its record kept. */
  removeAttachment: (evidenceId: string) => Promise<boolean>
  /** The attachments being left out, by evidence id: gone from every list of files at once. */
  removingAttachments: ReadonlySet<string>
  /** Take a file left out of the sign-off out of the open edits at once; what it gives back undoes it. */
  leaveOutFile: SignOffOutputsLeaveOut
  /** Save the ticket's primary Loom link. It does not post or decide. */
  saveRecordingLink: (url: string) => Promise<boolean>
  /** Add an optional Loom link. It does not post or decide. */
  addRecordingExtra: (url: string, label?: string) => Promise<boolean>
  /** Change one extra. An empty label clears it. It does not post or decide. */
  editRecordingExtra: (id: string, url: string, label?: string) => Promise<boolean>
  /** Remove one extra. It does not post or decide. */
  removeRecordingExtra: (id: string) => Promise<boolean>
  /** Upload a video onto the ticket's report. It does not post or decide. */
  uploadRecording: (file: ChatAttachmentFile) => Promise<boolean>
  recordingBusy: GroupSignOffState['recordingBusy']
  recordingError: string | null
  /** Read it again now — after a file was added to a leg's run, which no group update tells. */
  refresh: () => Promise<void>
}

const NO_OUTPUTS: SignOffOutputChipView[] = []

/**
 * A group run's one sign-off, read again on every update of the group run. Pass
 * no id for a run built some other way: nothing is read. An approval carries out
 * leg by leg, so its answer may still say `opening`; the updates say the rest.
 */
export function useGroupSignOff(groupRunId: string | undefined): UseGroupSignOff {
  const { token } = useAuth()
  const { ws, client, apiBaseUrl, sendFileFromUri } = useApi()
  const sender = useRef({ apiBaseUrl, token, sendFileFromUri })
  sender.current = { apiBaseUrl, token, sendFileFromUri }
  const { allProjects: projects } = useProjects()
  const decidedVia = useRef(client)
  decidedVia.current = client
  const store = useMemo(
    () => new GroupSignOffStore(groupRunId ?? '', () => decidedVia.current),
    [groupRunId],
  )
  const state = useSyncExternalStore(store.subscribe, store.getState, store.getState)

  useEffect(() => {
    if (token && groupRunId) void store.refresh()
  }, [token, groupRunId, store])

  useEffect(() => (token && groupRunId ? store.watch() : undefined), [token, groupRunId, store])

  useEffect(() => {
    if (!token || !groupRunId) return
    const offUpdate = ws.on(GROUP_SIGN_OFF_EVENT, (data: unknown) => {
      if ((data as { groupRunId?: string })?.groupRunId === groupRunId) void store.refresh()
    })
    const offReconnect = ws.onReconnect(() => void store.refresh())
    return () => {
      offUpdate()
      offReconnect()
    }
  }, [ws, token, groupRunId, store])

  const nameOf = useCallback(
    (id: string) => projects.find((p) => p.id === id)?.title ?? id,
    [projects],
  )

  const uploadRecording = useCallback(
    (file: ChatAttachmentFile) => store.uploadRecording(file, sender.current),
    [store],
  )

  return useMemo(
    () => ({
      screen: state.data ? groupSignOffScreen(state.data, state, nameOf) : undefined,
      outputs: state.data ? signOffOutputChips(state.data, state, nameOf) : NO_OUTPUTS,
      outputActions: {
        startEdit: store.startEdit,
        changeDraft: store.changeDraft,
        cancelEdit: store.cancelEdit,
        saveDraft: store.saveDraft,
        keepEdit: store.keepEdit,
        rewrite: store.rewrite,
      },
      readError: state.readError,
      actionError: state.actionError,
      acting: state.acting,
      decide: store.decide,
      deliverHandoff: store.deliverHandoff,
      complete: store.complete,
      holdComplete: store.holdComplete,
      resumeComplete: store.resumeComplete,
      retry: store.retry,
      bringInPushed: store.bringInPushed,
      resolveBase: store.resolveBase,
      readAttachment: store.readAttachment,
      removeAttachment: store.removeAttachment,
      removingAttachments: new Set(state.removingAttachments ?? []),
      leaveOutFile: store.leaveOutFile,
      saveRecordingLink: store.saveRecordingLink,
      addRecordingExtra: store.addRecordingExtra,
      editRecordingExtra: store.editRecordingExtra,
      removeRecordingExtra: store.removeRecordingExtra,
      uploadRecording,
      recordingBusy: state.recordingBusy,
      recordingError: state.recordingError,
      refresh: store.refresh,
    }),
    [state, store, nameOf, uploadRecording],
  )
}
