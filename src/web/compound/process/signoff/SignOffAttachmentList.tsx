import { useState } from 'react'
import {
  GROUP_SIGN_OFF_ATTACHMENT_REMOVE_TEXT,
  GROUP_SIGN_OFF_TEXT,
  type GroupSignOffAttachmentRow,
} from '../../../../headless'
import { IconDownload } from '../../../icons'
import Alert from '../../../primitives/Alert'
import { Button } from '../../../primitives/Button'
import { ConfirmDialog } from '../../../primitives/Modal'

/**
 * What a sign-off attaches to its pull requests and Slack post, each with its
 * download or link and — with `onRemove` — Remove, which asks first and takes
 * it out at once. Native peer: `native/compound/process/signoff/SignOffAttachmentList`.
 */
export default function SignOffAttachmentList({
  rows,
  onDownload,
  onRemove,
  confirming: initialConfirming,
}: {
  rows: readonly GroupSignOffAttachmentRow[]
  onDownload?: (row: GroupSignOffAttachmentRow) => void
  /** Leave one out of the sign-off, by evidence id, once confirmed; no Remove without it. */
  onRemove?: (evidenceId: string) => Promise<boolean>
  /** Open the remove confirm on this attachment — for a fixed showcase state. */
  confirming?: string
}) {
  const [confirming, setConfirming] = useState(initialConfirming)
  const asked = rows.find((row) => row.key === confirming)
  if (rows.length === 0) {
    return (
      <span className="text-[12.5px] text-(--text-muted)">{GROUP_SIGN_OFF_TEXT.attachNone}</span>
    )
  }
  return (
    <ul className="m-0 flex list-none flex-col divide-y divide-(--border-subtle) rounded-lg border border-(--border-subtle) bg-(--surface-base) p-0">
      {rows.map((row) => (
        <li key={row.key} className="flex min-w-0 flex-col gap-1 px-3 py-2">
          <div className="flex min-w-0 items-center gap-2">
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="wrap-break-word text-[12.5px] font-medium text-(--text-primary)">
                {row.name}
              </span>
              <span className="text-[11.5px] text-(--text-muted)">
                {row.kindLabel} · {row.projectName}
              </span>
            </span>
            {row.link ? (
              <a
                href={row.link.url}
                target="_blank"
                rel="noreferrer noopener"
                className="shrink-0 text-[12px] font-medium text-(--accent-primary) hover:underline"
              >
                {row.link.label}
              </a>
            ) : row.attachment.downloadPath && onDownload ? (
              <Button
                size="sm"
                variant="secondary"
                className="shrink-0 gap-1.5"
                loading={row.busy}
                onClick={() => onDownload(row)}
              >
                <IconDownload className="size-3.5" />
                {GROUP_SIGN_OFF_TEXT.download}
              </Button>
            ) : null}
            {onRemove ? (
              <Button
                size="sm"
                variant="ghost"
                className="shrink-0"
                aria-label={GROUP_SIGN_OFF_ATTACHMENT_REMOVE_TEXT.label(row.name)}
                onClick={() => setConfirming(row.key)}
              >
                {GROUP_SIGN_OFF_ATTACHMENT_REMOVE_TEXT.remove}
              </Button>
            ) : null}
          </div>
          {row.error ? <Alert variant="error">{row.error}</Alert> : null}
        </li>
      ))}
      {onRemove ? (
        <ConfirmDialog
          isOpen={asked !== undefined}
          onClose={() => setConfirming(undefined)}
          onConfirm={() => {
            if (asked) void onRemove(asked.key)
          }}
          title={GROUP_SIGN_OFF_ATTACHMENT_REMOVE_TEXT.label(asked?.name ?? '')}
          description={GROUP_SIGN_OFF_ATTACHMENT_REMOVE_TEXT.confirm(asked?.name ?? '')}
          confirmLabel={GROUP_SIGN_OFF_ATTACHMENT_REMOVE_TEXT.remove}
          cancelLabel={GROUP_SIGN_OFF_ATTACHMENT_REMOVE_TEXT.keep}
          destructive
        />
      ) : null}
    </ul>
  )
}
