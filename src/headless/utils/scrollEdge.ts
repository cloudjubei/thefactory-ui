import { SCROLL_EDGE_SLACK_PX } from './scrollEdgeConstants'
import type { ScrollBox } from './scrollEdgeTypes'

/** Whether a scrolling box has more below what it shows. Pure. */
export function scrollMoreBelow({ scrollTop, clientHeight, scrollHeight }: ScrollBox): boolean {
  return scrollTop + clientHeight < scrollHeight - SCROLL_EDGE_SLACK_PX
}
