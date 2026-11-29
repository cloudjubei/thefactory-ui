import type { View } from 'react-native'

/**
 * What a scrolling screen hands the views inside it so one can bring itself
 * into view: scroll until that view's top shows. Left out, nothing scrolls.
 */
export type ScrollReveal = {
  reveal?: (target: View | null) => void
}
