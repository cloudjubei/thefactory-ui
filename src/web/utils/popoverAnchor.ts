/** Where a popover opens, fixed to the screen: under its trigger, or above it. */
export type PopoverAnchor = { left: number; top?: number; bottom?: number }

/** Room a popover needs below its trigger before it opens above it instead. */
export const POPOVER_ROOM_PX = 280
const POPOVER_GAP_PX = 6

/** Where a popover opens: under its trigger, or above it when the screen ends first. */
export function popoverAnchor(rect: DOMRect, viewportHeight: number): PopoverAnchor {
  const below = viewportHeight - rect.bottom
  return below >= POPOVER_ROOM_PX
    ? { left: rect.left, top: rect.bottom + POPOVER_GAP_PX }
    : { left: rect.left, bottom: viewportHeight - rect.top + POPOVER_GAP_PX }
}
