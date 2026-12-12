import { withAttaching, type TicketUpdateCardFile } from '../../../headless'
import SignOffAttachment from './SignOffAttachment'
import SignOffAttachmentAdd, { type SignOffAttachmentAddProps } from './SignOffAttachmentAdd'

export type SignOffAttachedFilesProps = {
  attachments: { label: string; files: readonly TicketUpdateCardFile[] }
  /** The files being left out of the sign-off, gone at once. */
  removing?: ReadonlySet<string>
  /** The files being attached, shown at once. */
  attaching?: readonly TicketUpdateCardFile[]
  /** The attached files nothing in the message's words speaks of: each flagged in red. */
  uncited?: ReadonlySet<string>
  /** Add another: from what was filed, or from the person's disk. */
  add?: SignOffAttachmentAddProps
}

/**
 * The files a Slack post goes out with, each as the standard attachment tile
 * with pointing left out, whose hover callout shows it larger with Full screen;
 * a file being left out of the sign-off is gone at once — its one Remove is on
 * the sign-off's attachment list — one attached shows at once, and one the
 * words do not speak of is flagged in red. With `add`, Add follows. Native
 * peer: `native/compound/process/SignOffAttachedFiles`.
 */
export default function SignOffAttachedFiles({
  attachments,
  removing,
  attaching,
  uncited,
  add,
}: SignOffAttachedFilesProps) {
  const files = withAttaching(attachments.files, attaching ?? [], removing ?? new Set())
  if (files.length === 0 && !add) return null
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      {files.length > 0 ? (
        <>
          <span className="text-[12px] text-(--text-muted)">{attachments.label}</span>
          <div className="flex min-w-0 flex-wrap items-start gap-2">
            {files.map((file) => (
              <SignOffAttachment
                key={file.key}
                file={file}
                uncited={uncited?.has(file.evidenceId) === true}
              />
            ))}
          </div>
        </>
      ) : null}
      {add ? <SignOffAttachmentAdd {...add} /> : null}
    </div>
  )
}
