import type { ReactNode } from 'react'
import { View } from 'react-native'
import type { AttachmentPointing } from '../../../../headless/hooks/useAttachmentPointing'
import type { AttachmentPlace } from '../../../../headless/utils/appNotesTypes'
import { attachmentWholeTarget } from '../../../../headless/utils/attachmentPointing'
import type { ShownMedia } from '../../../../headless/utils/attachmentPointingTypes'
import AttachmentMarks from './AttachmentMarks'
import type { AttachmentDrawnNote } from './attachmentViewerTypes'

export interface AttachmentPointedMediaProps {
  pointing: AttachmentPointing
  drawn: readonly AttachmentDrawnNote[]
  /** The media as it is drawn: its size on screen and its own. */
  shown: ShownMedia
  /** The place this picture is: its page, or the paused moment. */
  place: AttachmentPlace
  /** A press with no drag in this mode takes the whole picture, page or moment. */
  wholeOnPress: boolean
  /** Before a drag starts, as a video pauses. */
  onDrawStart?: () => void
  children: ReactNode
}

/**
 * A picture, a page or a frame at its drawn size with the notes on it, where a drag in Mark or
 * Capture makes a note at this place (and a press, where the mode takes it, the whole of it).
 */
export default function AttachmentPointedMedia({
  pointing,
  drawn,
  shown,
  place,
  wholeOnPress,
  onDrawStart,
  children,
}: AttachmentPointedMediaProps) {
  const adapter = pointing.adapter
  const drawing = !!adapter && (pointing.mode === 'mark' || pointing.mode === 'capture')
  const kind = pointing.mode === 'capture' ? 'capture' : undefined
  const draft = pointing.draft
  const draftBox = draft && adapter ? adapter.boxOf(draft.target, place, shown) : null
  return (
    <View
      style={{ width: shown.drawnWidth, height: shown.drawnHeight, position: 'relative' }}
      onTouchStart={drawing ? onDrawStart : undefined}
    >
      {children}
      <AttachmentMarks
        drawn={drawn}
        boxOf={(target) => adapter?.boxOf(target, place, shown)}
        linkedNoteId={pointing.linkedNoteId}
        flashNoteId={pointing.flashNoteId}
        onLinkNote={pointing.onLinkNote}
        draftBox={draftBox ?? null}
        drawing={drawing}
        onBox={(box) => {
          if (adapter) pointing.startDraft(adapter.targetOf(box, place, shown), kind)
        }}
        {...(wholeOnPress
          ? {
              onPress: () => {
                const whole = attachmentWholeTarget(pointing.attachment.viewer, place, shown)
                if (whole) pointing.startDraft(whole, kind)
              },
            }
          : {})}
      />
    </View>
  )
}
