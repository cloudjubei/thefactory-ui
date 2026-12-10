import { SIGN_OFF_ATTACHMENTS_TEXT as copy, type SignOffAttachmentFlag } from '../../../headless'
import Alert from '../../primitives/Alert'
import { Button } from '../../primitives/Button'

export type SignOffAttachmentFlagsProps = {
  flags: readonly SignOffAttachmentFlag[]
  /** Opens the message to reword the lines; left out, the lines are only named. */
  onEdit?: () => void
}

/**
 * Removed attachments whose lines still speak of them, each named with those
 * lines: they were taken out and saved, and Edit message opens the message to
 * reword. Native peer: `native/compound/process/SignOffAttachmentFlags`.
 */
export default function SignOffAttachmentFlags({ flags, onEdit }: SignOffAttachmentFlagsProps) {
  if (flags.length === 0) return null
  return (
    <Alert variant="info">
      <span className="flex min-w-0 flex-col gap-1.5">
        {flags.map((flag) => (
          <span key={flag.name} className="flex min-w-0 flex-col gap-1">
            <span>{copy.flagged(flag.name)}</span>
            {flag.lines.map((line) => (
              <code key={line} className="wrap-anywhere">
                {line}
              </code>
            ))}
          </span>
        ))}
        {onEdit ? (
          <span>
            <Button size="sm" variant="secondary" onClick={onEdit}>
              {copy.editMessage}
            </Button>
          </span>
        ) : null}
      </span>
    </Alert>
  )
}
