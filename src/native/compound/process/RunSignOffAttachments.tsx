import { useCallback } from 'react'
import { Text, View } from 'react-native'

import {
  GROUP_SIGN_OFF_TEXT,
  evidenceDataUri,
  signOffAttachmentFileName,
  useProjects,
  useRunSignOffAttachments,
  type GroupSignOffAttachmentRow,
  type SignOffOutputsLeaveOut,
} from '../../../headless'
import { FILE_PREVIEW_FALLBACK_MEDIA_TYPE } from '../../../headless/utils/filePreviewConstants'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import Alert from '../../primitives/Alert'
import type { SaveFileHandler } from '../chat/signoff'
import SignOffAttachmentList from './signoff/SignOffAttachmentList'

export interface RunSignOffAttachmentsProps {
  runId: string
  /** The run's park, so a new stop reads the list again. */
  parkedAt: number | undefined
  /** The run's outputs: a file removed leaves their open edits at once, and comes back if refused. */
  outputs?: SignOffOutputsLeaveOut
  /** Puts a file where the user can reach it; downloads stay hidden without it. */
  onSaveFile?: SaveFileHandler
}

/**
 * Native peer of web's `RunSignOffAttachments`: what a run's sign-off attaches
 * to its pull request and Slack post, each downloadable — saved where the
 * person can reach it — and with Remove while the run goes on: asked first,
 * gone at once, its citations dropped too. Nothing when it attaches nothing.
 */
export default function RunSignOffAttachments({
  runId,
  parkedAt,
  onSaveFile,
  outputs,
}: RunSignOffAttachmentsProps) {
  const { theme } = useNativeTheme()
  const { allProjects } = useProjects()
  const nameOf = useCallback(
    (projectId: string) => allProjects.find((p) => p.id === projectId)?.title || projectId,
    [allProjects],
  )
  const list = useRunSignOffAttachments(runId, nameOf, parkedAt, outputs)
  const download = useCallback(
    (row: GroupSignOffAttachmentRow) => {
      void list.readAttachment(row.attachment).then((bytes) => {
        const mediaType = row.attachment.mediaType ?? FILE_PREVIEW_FALLBACK_MEDIA_TYPE
        const dataUri = bytes && evidenceDataUri(bytes, mediaType)
        if (dataUri) void onSaveFile?.({ name: signOffAttachmentFileName(row.attachment), dataUri })
      })
    },
    [list, onSaveFile],
  )
  if (list.rows.length === 0 && !list.actionError) return null
  return (
    <View style={{ gap: 6 }}>
      <Text style={{ fontSize: 12.5, color: theme.text.muted }}>{GROUP_SIGN_OFF_TEXT.attach}</Text>
      <SignOffAttachmentList
        rows={list.rows}
        {...(onSaveFile ? { onDownload: download } : {})}
        {...(list.canRemove ? { onRemove: list.remove } : {})}
      />
      {list.actionError ? <Alert variant="error">{list.actionError}</Alert> : null}
    </View>
  )
}
