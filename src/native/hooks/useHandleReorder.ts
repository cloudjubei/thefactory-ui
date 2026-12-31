import { useRef, useState } from 'react'
import {
  Animated,
  PanResponder,
  type GestureResponderHandlers,
  type LayoutChangeEvent,
  type ViewStyle,
} from 'react-native'
import { listDragSlot, listRowShift, listSlotTops } from '../../headless/utils/listDragSlots'

export type UseHandleReorderInput = {
  /** The rows in the order they are shown. */
  ids: readonly string[]
  /** A row was let go at another place, counted from 0. */
  onMove: (id: string, toIndex: number) => void
}

export type HandleReorder = {
  draggingId: string | undefined
  /** For the handle of a row: a finger on it holds the row at once, and what it stands in does not scroll. */
  handleProps: (id: string) => GestureResponderHandlers
  /** For the row itself, an `Animated.View`. */
  rowProps: (id: string) => {
    onLayout: (e: LayoutChangeEvent) => void
    style: Animated.WithAnimatedObject<ViewStyle>
  }
}

/**
 * Native peer of web's `useDragReorder` for a short list among other things:
 * its rows are dragged by a handle, inside whatever scrolls the page, and the
 * others move aside. A long list that scrolls by itself is a `DragReorderList`.
 */
export function useHandleReorder({ ids, onMove }: UseHandleReorderInput): HandleReorder {
  const [held, setHeld] = useState<{ id: string; slot: number }>()
  const heights = useRef(new Map<string, number>()).current
  const pans = useRef(new Map<string, GestureResponderHandlers>()).current
  const dragY = useRef(new Animated.Value(0)).current

  const drag = (id: string, byY: number) => {
    const from = ids.indexOf(id)
    if (from < 0) return
    const rows = ids.map((of) => heights.get(of) ?? 0)
    const height = rows[from] ?? 0
    const top = listSlotTops(rows)[from] ?? 0
    const room = rows.reduce((sum, of) => sum + of, 0) - height
    dragY.setValue(Math.min(room - top, Math.max(-top, byY)))
    const slot = listDragSlot(rows, from, top + byY + height / 2)
    setHeld((before) => (before?.id === id && before.slot === slot ? before : { id, slot }))
  }
  const drop = (id: string) => {
    setHeld(undefined)
    if (held?.id === id && ids.includes(id) && held.slot !== ids.indexOf(id)) onMove(id, held.slot)
  }
  const latest = useRef({ drag, drop })
  latest.current = { drag, drop }

  const handleProps = (id: string): GestureResponderHandlers => {
    const known = pans.get(id)
    if (known) return known
    const { panHandlers } = PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => latest.current.drag(id, 0),
      onPanResponderMove: (_e, { dy }) => latest.current.drag(id, dy),
      onPanResponderRelease: () => latest.current.drop(id),
      onPanResponderTerminate: () => setHeld(undefined),
    })
    pans.set(id, panHandlers)
    return panHandlers
  }

  const translateOf = (id: string) => {
    if (!held) return 0
    if (held.id === id) return dragY
    const from = ids.indexOf(held.id)
    return from < 0 ? 0 : listRowShift(ids.indexOf(id), from, held.slot, heights.get(held.id) ?? 0)
  }

  return {
    draggingId: held?.id,
    handleProps,
    rowProps: (id) => ({
      onLayout: (e) => void heights.set(id, e.nativeEvent.layout.height),
      style: {
        transform: [{ translateY: translateOf(id) }],
        ...(held?.id === id ? { zIndex: 1 } : {}),
      },
    }),
  }
}
