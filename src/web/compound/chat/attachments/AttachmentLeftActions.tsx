import type { AttachmentLeftFile } from '../../../../headless/utils/attachmentPointingTypes'
import { IconExternalLink } from '../../../icons'
import { Button } from '../../../primitives/Button'

export type AttachmentLeftActionsProps = {
  left: AttachmentLeftFile
  /** Back to the file: loads it again in the frame. */
  onBackToFile?: () => void
  /** Open here in the in-app browser: the page's address in the browser beside the chat, where Pick works. */
  onOpenHere?: (url: string) => void
}

/**
 * Both ways out once an HTML file's page left the file, in one place: Back to the file, and Open
 * here in the in-app browser when the page gave its address.
 */
export default function AttachmentLeftActions({
  left,
  onBackToFile,
  onOpenHere,
}: AttachmentLeftActionsProps) {
  const openHere = left.openHere
  if (!onBackToFile && !(openHere && onOpenHere)) return null
  return (
    <span className="flex shrink-0 flex-col items-end gap-1.5">
      {onBackToFile ? (
        <Button variant="secondary" size="sm" className="shrink-0" onClick={onBackToFile}>
          {left.back}
        </Button>
      ) : null}
      {openHere && onOpenHere ? (
        <Button
          variant="secondary"
          size="sm"
          className="shrink-0"
          onClick={() => onOpenHere(openHere.url)}
        >
          <IconExternalLink className="size-3.5" />
          {openHere.label}
        </Button>
      ) : null}
    </span>
  )
}
