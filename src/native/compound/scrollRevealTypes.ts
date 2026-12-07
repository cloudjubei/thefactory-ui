import type { View } from 'react-native'

/**
 * What a scrolling screen hands the views inside it so one can bring itself
 * into view: scroll until that view's top shows. Left out, nothing scrolls.
 */
export type ScrollReveal = {
  reveal?: (target: View | null) => void
  /** Where a view's top is in the scrolled content, handed to `onTop`. */
  measure?: (target: View | null, onTop: (y: number) => void) => void
  /** Hear when the person starts scrolling; answers how to stop listening. */
  onUserScroll?: (listener: () => void) => () => void
}
