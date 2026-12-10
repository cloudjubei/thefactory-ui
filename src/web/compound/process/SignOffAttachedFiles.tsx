import {
  SIGN_OFF_ATTACHMENT_VIDEO_VIEW,
  SIGN_OFF_ATTACHMENTS_TEXT as copy,
  shownAttachments,
  useSignOffAttachmentMedia,
  type TicketUpdateCardFile,
} from '../../../headless'
import { IconDelete } from '../../icons'
import { Button } from '../../primitives/Button'
import AttachmentFileChip from '../chat/AttachmentFileChip'
import SentVideoAttachment from '../chat/SentVideoAttachment'
import SignOffImageAttachment from './SignOffImageAttachment'

export type SignOffAttachedFilesProps = {
  attachments: { label: string; files: readonly TicketUpdateCardFile[] }
  /** Takes one out of the post; without it the files are only shown. */
  onRemove?: (file: TicketUpdateCardFile) => void
  /** The files being taken out, gone at once. */
  removing?: ReadonlySet<string>
}

function RemoveButton({ name, onRemove }: { name: string; onRemove: () => void }) {
  return (
    <Button
      variant="danger"
      size="icon"
      aria-label={copy.remove(name)}
      title={copy.remove(name)}
      onClick={onRemove}
    >
      <IconDelete className="size-4" />
    </Button>
  )
}

function AttachedFile({
  file,
  onRemove,
}: {
  file: TicketUpdateCardFile
  onRemove?: (file: TicketUpdateCardFile) => void
}) {
  const { previewUrl, videoSource } = useSignOffAttachmentMedia(file.link)
  const remove = onRemove ? (
    <RemoveButton name={file.name} onRemove={() => onRemove(file)} />
  ) : undefined
  if (file.kind === 'image') {
    return (
      <SignOffImageAttachment
        path={file.evidenceId}
        name={file.name}
        getPreviewUrl={previewUrl}
        {...(remove ? { actions: remove } : {})}
      />
    )
  }
  if (file.kind === 'video') {
    return (
      <SentVideoAttachment
        name={file.name}
        view={SIGN_OFF_ATTACHMENT_VIDEO_VIEW}
        source={videoSource}
        {...(remove ? { actions: remove } : {})}
      />
    )
  }
  return (
    <span className="inline-flex items-center gap-1 self-start">
      <AttachmentFileChip path={file.name} name={file.name} />
      {remove}
    </span>
  )
}

/**
 * The files a Slack post goes out with: a picture as a small thumbnail whose
 * hover callout shows it larger with Full screen and its buttons, a recording
 * as the chat's player with full screen, any other file as its chip. With `onRemove`, each carries the
 * delete button, and a file taken out is gone at once. Native peer:
 * `native/compound/process/SignOffAttachedFiles`.
 */
export default function SignOffAttachedFiles({
  attachments,
  onRemove,
  removing,
}: SignOffAttachedFilesProps) {
  const files = removing ? shownAttachments(attachments.files, removing) : attachments.files
  if (files.length === 0) return null
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <span className="text-[12px] text-(--text-muted)">{attachments.label}</span>
      <div className="flex min-w-0 flex-wrap items-start gap-2">
        {files.map((file) => (
          <AttachedFile key={file.key} file={file} {...(onRemove ? { onRemove } : {})} />
        ))}
      </div>
    </div>
  )
}
