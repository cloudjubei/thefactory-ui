import { useMemo, useRef } from 'react'
import { PanResponder, type View } from 'react-native'
import type { NotesEdgeSwipe } from './attachmentViewerTypes'
import {
  attachmentEdgeSwipeClaims,
  attachmentEdgeSwipeOpens,
} from '../../../../headless/utils/notesPanel'

/**
 * The swipe in from the right edge that opens a file's notes, for the view holding the file and
 * the tab. It never takes a touch as it starts, so a tap on a tick, a line or a flag by the edge
 * goes to it, and a scroll stays a scroll; it takes a move only once it goes left from the edge.
 * Off (`enabled` false) while the notes are out or a drag marks the file.
 */
export function useNotesEdgeSwipe(onReveal: () => void, enabled: boolean): NotesEdgeSwipe {
  const ref = useRef<View | null>(null)
  const room = useRef({ x: 0, width: 0 })
  const latest = useRef({ onReveal, enabled })
  latest.current = { onReveal, enabled }
  const responder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onMoveShouldSetPanResponderCapture: (_, { x0, dx, dy }) =>
          latest.current.enabled &&
          attachmentEdgeSwipeClaims(x0 - room.current.x, dx, dy, room.current.width),
        onPanResponderTerminationRequest: () => false,
        onPanResponderRelease: (_, { x0, dx }) => {
          if (attachmentEdgeSwipeOpens(x0 - room.current.x, dx, room.current.width))
            latest.current.onReveal()
        },
      }),
    [],
  )
  return {
    ref,
    panHandlers: responder.panHandlers,
    onLayout: (event) => {
      room.current = { ...room.current, width: event.nativeEvent.layout.width }
      ref.current?.measureInWindow?.((x) => {
        room.current = { ...room.current, x }
      })
    },
  }
}
