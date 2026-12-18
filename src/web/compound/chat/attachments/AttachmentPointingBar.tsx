import type { AttachmentPointing } from '../../../../headless/hooks/useAttachmentPointing'
import { APP_POINTING_DEFAULT_OPTIONS } from '../../../../headless/utils/appNotesConstants'
import { attachmentNoteSource } from '../../../../headless/utils/attachmentPointing'
import AppPointingBar from '../AppPointingBar'
import AttachmentLeftActions from './AttachmentLeftActions'

export type AttachmentPointingBarProps = {
  pointing: AttachmentPointing
  /** The viewer's where line: `PDF · page 2 of 4`. */
  where: string
  /** Stops pointing (the file stays open). */
  onClose: () => void
  /** Back to the file, once an HTML file's page left it: loads the file again. */
  onBackToFile?: () => void
  /** Open here in the in-app browser, beside Back to the file: the page's address beside the chat. */
  onOpenHere?: (url: string) => void
  /** A phone: under the file, the modes as a dock. */
  compact?: boolean
  /** The composer's notes, on the phone's Chat button. */
  noteCount?: number
  /** A phone's Chat button: the chat with every note, over the file. */
  onShowChat?: () => void
  /** Docked under the viewer's header in full screen, instead of above the composer. */
  placement?: 'top' | 'bottom'
}

/**
 * The pointing bar while a chat points at one of its files: what it points at (the file, or the
 * page an HTML file went to) truncated with its whole name on hover, where in the file, the modes
 * that kind of file offers with their hints, and Close; no Options, which a file has none of. Once an HTML file's page left the file the
 * where line says so and Back to the file and Open here in the in-app browser follow the modes; on
 * a phone they sit under the viewer's header instead, and Pick is not offered until it is back.
 */
export default function AttachmentPointingBar({
  pointing,
  where,
  onClose,
  onBackToFile,
  onOpenHere,
  compact = false,
  noteCount = 0,
  onShowChat,
  placement = 'bottom',
}: AttachmentPointingBarProps) {
  const left = pointing.left
  return (
    <AppPointingBar
      pointing={{
        source: attachmentNoteSource(pointing.attachment),
        name: pointing.attachment.title,
        mode: pointing.mode,
        onModeChange: pointing.setMode,
        options: APP_POINTING_DEFAULT_OPTIONS,
        onOptionsChange: () => {},
        onClose,
      }}
      heading={pointing.title}
      where={left?.where ?? where}
      hint={pointing.hint}
      modes={pointing.modes.map((mode) => mode.value)}
      compact={compact}
      noteCount={noteCount}
      {...(onShowChat ? { onShowChat } : {})}
      placement={placement}
      optionsShown={false}
      {...(left && !compact
        ? {
            trailing: (
              <AttachmentLeftActions
                left={left}
                {...(onBackToFile ? { onBackToFile } : {})}
                {...(onOpenHere ? { onOpenHere } : {})}
              />
            ),
          }
        : {})}
    />
  )
}
