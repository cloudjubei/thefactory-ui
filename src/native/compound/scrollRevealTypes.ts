/**
 * A view that can say where it is against another, as react-native's `View`
 * does. Typed by the one method used, so a `View` from any copy of
 * react-native fits: what it measures against is the scrolled content's own
 * view, typed as each copy types its host views, so left open here. It must
 * not be flattened away: give it `collapsable={false}`.
 */
export type RevealTarget = {
  measureLayout(
    relativeTo: never,
    onSuccess: (left: number, top: number, width: number, height: number) => void,
    onFail?: () => void,
  ): void
}

/**
 * The scrolling side of a react-native `ScrollView`, typed by the methods
 * used, so a `ScrollView` from any copy of react-native fits.
 * `getInnerViewRef` is the scrolled content's own view: react-native has it
 * from 0.76 and react-native-web too, though react-native's types leave it out.
 */
export type RevealScroller = {
  scrollTo(options: { y: number; animated?: boolean }): void
  getInnerViewRef?(): object | null
}

/**
 * What a scrolling screen hands the views inside it so one can bring itself
 * into view: scroll until that view's top shows. Left out, nothing scrolls.
 */
export type ScrollReveal = {
  reveal?(target: RevealTarget | null): void
  /** Where a view's top is in the scrolled content, handed to `onTop`. */
  measure?(target: RevealTarget | null, onTop: (y: number) => void): void
  /** Hear when the person starts scrolling; answers how to stop listening. */
  onUserScroll?(listener: () => void): () => void
}
