import { useState } from 'react'
import { View } from 'react-native'
import type { ChatAppNoteTarget } from 'thefactory-tools/types'
import {
  APP_NOTE_MIN_MARK_PX,
  APP_POINTING_TEXT,
} from '../../../../headless/utils/appNotesConstants'
import type { AppPageMark } from '../../../../headless/utils/appNotesTypes'
import type { ViewBox } from '../../../../headless/utils/attachmentPointingTypes'
import { useNativeTheme } from '../../../hooks/useNativeTheme'
import AppPageNotes from '../AppPageNotes'
import type { AttachmentDrawnNote } from './attachmentViewerTypes'

export interface AttachmentMarksProps {
  drawn: readonly AttachmentDrawnNote[]
  /** A target's box over the media as it is drawn now, or none when it is not at this place. */
  boxOf: (target: ChatAppNoteTarget) => ViewBox | undefined
  linkedNoteId?: string | null
  flashNoteId?: string | null
  onLinkNote?: (id: string | null) => void
  /** The box of the note waiting for its comment. */
  draftBox?: ViewBox | null
  /** Mark or Capture: a drag draws a box. */
  drawing: boolean
  onBox: (box: ViewBox) => void
  /** A press with no drag: the whole page or moment, where the mode takes one. */
  onPress?: () => void
}

type Point = { x: number; y: number }

const between = (a: Point, b: Point): ViewBox => ({
  x: Math.min(a.x, b.x),
  y: Math.min(a.y, b.y),
  width: Math.abs(a.x - b.x),
  height: Math.abs(a.y - b.y),
})

const place = (box: ViewBox) => ({
  position: 'absolute' as const,
  left: box.x,
  top: box.y,
  width: box.width,
  height: box.height,
})

/**
 * The notes drawn over a picture, a page or a paused frame, numbered as their rows are (the agent's
 * in its colour, those already sent faint), and, in Mark or Capture, the surface a drag draws a box on. A press with no drag
 * takes the whole page or moment where the mode allows it.
 */
export default function AttachmentMarks({
  drawn,
  boxOf,
  linkedNoteId,
  flashNoteId,
  onLinkNote,
  draftBox,
  drawing,
  onBox,
  onPress,
}: AttachmentMarksProps) {
  const { theme } = useNativeTheme()
  const [drag, setDrag] = useState<{ from: Point; to: Point } | null>(null)
  const marks: AppPageMark[] = drawn.flatMap(({ note, badge, agent, dimmed }) =>
    note.targets.flatMap((target) => {
      const box = boxOf(target)
      return box
        ? [
            {
              id: note.id,
              badge,
              agent,
              kind: target.kind === 'element' ? ('element' as const) : ('area' as const),
              box,
              ...(dimmed ? { dimmed } : {}),
            },
          ]
        : []
    }),
  )
  const at = (event: { nativeEvent: { locationX: number; locationY: number } }): Point => ({
    x: event.nativeEvent.locationX,
    y: event.nativeEvent.locationY,
  })
  return (
    <View
      pointerEvents="box-none"
      style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }}
    >
      <AppPageNotes
        marks={marks}
        numbers
        {...(linkedNoteId !== undefined ? { linkedNoteId } : {})}
        {...(flashNoteId !== undefined ? { flashNoteId } : {})}
        {...(onLinkNote ? { onLinkNote } : {})}
      />
      {drawing ? (
        <View
          accessibilityLabel={APP_POINTING_TEXT.markSurface}
          style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }}
          onStartShouldSetResponder={() => true}
          onMoveShouldSetResponder={() => true}
          onResponderGrant={(event) => {
            const point = at(event)
            setDrag({ from: point, to: point })
          }}
          onResponderMove={(event) => {
            const point = at(event)
            setDrag((now) => (now ? { ...now, to: point } : now))
          }}
          onResponderRelease={(event) => {
            if (!drag) return
            const box = between(drag.from, at(event))
            setDrag(null)
            if (box.width >= APP_NOTE_MIN_MARK_PX && box.height >= APP_NOTE_MIN_MARK_PX) onBox(box)
            else onPress?.()
          }}
          onResponderTerminate={() => setDrag(null)}
        >
          {drag ? (
            <View
              pointerEvents="none"
              style={{
                ...place(between(drag.from, drag.to)),
                borderWidth: 2,
                borderStyle: 'dashed',
                borderColor: theme.accent.primary,
              }}
            />
          ) : null}
        </View>
      ) : null}
      {draftBox ? (
        <View
          testID="attachment-draft-box"
          pointerEvents="none"
          style={{
            ...place(draftBox),
            borderWidth: 3,
            borderRadius: 6,
            borderColor: theme.accent.primary,
          }}
        />
      ) : null}
    </View>
  )
}
