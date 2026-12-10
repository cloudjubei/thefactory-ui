import { useState } from 'react'
import {
  SIGN_OFF_ATTACHMENTS_TEXT as copy,
  ticketUpdateCardFile,
  type SignOffFilePlace,
  type TicketUpdateCardFile,
  type UseSignOffFiles,
} from '../../../headless'
import { IconPlus } from '../../icons'
import { Button } from '../../primitives/Button'
import SignOffAttachmentTile from './SignOffAttachmentTile'
import SignOffFileAdd from './signoff/SignOffFileAdd'

export type SignOffAttachmentAddProps = {
  /** What was filed for this work and is not attached: each a tile to attach. */
  filed: readonly TicketUpdateCardFile[]
  onAttach: (file: TicketUpdateCardFile) => void
  /** Where a file from the person's disk is filed, and the filing; with it, it can be added too. */
  upload?: { places: readonly SignOffFilePlace[]; files: UseSignOffFiles }
  /** Starts open, as a showcase state shows it. */
  defaultOpen?: boolean
}

/**
 * Add an attachment to a Slack post: Add opens what was filed for this work
 * and is not attached — each tile with Attach in its corner — and, where a
 * file can be filed, one from the person's disk, filed as theirs and attached
 * once it is in. Native peer: `native/compound/process/SignOffAttachmentAdd`.
 */
export default function SignOffAttachmentAdd({
  filed,
  onAttach,
  upload,
  defaultOpen = false,
}: SignOffAttachmentAddProps) {
  const [open, setOpen] = useState(defaultOpen)
  if (!open) {
    return (
      <div>
        <Button size="sm" variant="secondary" onClick={() => setOpen(true)}>
          <IconPlus className="size-3.5" />
          {copy.add}
        </Button>
      </div>
    )
  }
  const files: UseSignOffFiles | undefined = upload
    ? {
        ...upload.files,
        add: async (target, file) => {
          const added = await upload.files.add(target, file)
          if (added) onAttach(ticketUpdateCardFile(added))
          return added
        },
      }
    : undefined
  return (
    <div className="flex min-w-0 flex-col gap-2 rounded-md border border-(--border-subtle) p-2.5">
      <span className="text-[12px] font-medium text-(--text-secondary)">{copy.filed}</span>
      {filed.length > 0 ? (
        <div className="flex min-w-0 flex-wrap items-start gap-2">
          {filed.map((file) => (
            <SignOffAttachmentTile
              key={file.key}
              file={file}
              corner={
                <Button
                  size="icon"
                  variant="primary"
                  aria-label={copy.addOne(file.name)}
                  title={copy.addOne(file.name)}
                  onClick={() => onAttach(file)}
                >
                  <IconPlus className="size-4" />
                </Button>
              }
            />
          ))}
        </div>
      ) : (
        <span className="text-[12px] text-(--text-muted)">{copy.noneFiled}</span>
      )}
      {upload && files ? (
        <div className="flex min-w-0 flex-col gap-1">
          <span className="text-[12px] font-medium text-(--text-secondary)">{copy.fromDisk}</span>
          <SignOffFileAdd places={upload.places} files={files} />
        </div>
      ) : null}
      <div>
        <Button size="sm" variant="secondary" onClick={() => setOpen(false)}>
          {copy.close}
        </Button>
      </div>
    </div>
  )
}
