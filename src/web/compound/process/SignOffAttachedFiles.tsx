import {
  SIGN_OFF_ATTACHMENTS_TEXT as copy,
  shownAttachments,
  type TicketUpdateCardFile,
} from '../../../headless'
import { IconDelete } from '../../icons'
import { Button } from '../../primitives/Button'
import SignOffAttachmentTile from './SignOffAttachmentTile'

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

/**
 * The files a Slack post goes out with, each as the same small tile — its
 * picture, play button or type, its type icon and its name — whose hover
 * callout shows it larger with Full screen and, with `onRemove`, the delete
 * button; a file taken out is gone at once. Native peer:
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
          <SignOffAttachmentTile
            key={file.key}
            file={file}
            {...(onRemove
              ? { actions: <RemoveButton name={file.name} onRemove={() => onRemove(file)} /> }
              : {})}
          />
        ))}
      </div>
    </div>
  )
}
