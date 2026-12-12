import { useCallback } from 'react'
import {
  GROUP_SIGN_OFF_TEXT,
  signOffAttachmentFileName,
  useProjects,
  useRunSignOffAttachments,
  type GroupSignOffAttachmentRow,
  type SignOffOutputsLeaveOut,
} from '../../../headless'
import Alert from '../../primitives/Alert'
import SignOffAttachmentList from './signoff/SignOffAttachmentList'

const REVOKE_AFTER_MS = 60_000

function saveBytes(bytes: ArrayBuffer, row: GroupSignOffAttachmentRow): void {
  const { mediaType } = row.attachment
  const blob = new Blob([bytes], mediaType ? { type: mediaType } : {})
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = signOffAttachmentFileName(row.attachment)
  link.rel = 'noopener'
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), REVOKE_AFTER_MS)
}

export interface RunSignOffAttachmentsProps {
  runId: string
  /** The run's park, so a new stop reads the list again. */
  parkedAt: number | undefined
  /** The run's outputs: a file removed leaves their open edits at once, and comes back if refused. */
  outputs?: SignOffOutputsLeaveOut
}

/**
 * What a run's sign-off attaches to its pull request and Slack post, each
 * downloadable and — while the run goes on — with Remove, which asks first and
 * takes it out at once. Nothing when it attaches nothing. Native peer:
 * `native/compound/process/RunSignOffAttachments`.
 */
export default function RunSignOffAttachments({
  runId,
  parkedAt,
  outputs,
}: RunSignOffAttachmentsProps) {
  const { allProjects } = useProjects()
  const nameOf = useCallback(
    (projectId: string) => allProjects.find((p) => p.id === projectId)?.title || projectId,
    [allProjects],
  )
  const list = useRunSignOffAttachments(runId, nameOf, parkedAt, outputs)
  const download = useCallback(
    (row: GroupSignOffAttachmentRow) => {
      void list.readAttachment(row.attachment).then((bytes) => {
        if (bytes) saveBytes(bytes, row)
      })
    },
    [list],
  )
  if (list.rows.length === 0 && !list.actionError) return null
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <span className="text-[12px] text-(--text-muted)">{GROUP_SIGN_OFF_TEXT.attach}</span>
      <SignOffAttachmentList
        rows={list.rows}
        onDownload={download}
        {...(list.canRemove ? { onRemove: list.remove } : {})}
      />
      {list.actionError ? <Alert variant="error">{list.actionError}</Alert> : null}
    </div>
  )
}
