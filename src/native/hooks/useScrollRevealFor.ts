import { useCallback, useMemo, useRef, type RefObject } from 'react'
import type { ScrollView, View } from 'react-native'

import { nativeSpace } from '../../tokens/native'
import type { ScrollReveal } from '../compound/scrollRevealTypes'

/**
 * A screen's `ScrollReveal` for its `ScrollView`: bring a view into view,
 * measure where it is, and tell who listens when the person starts to scroll.
 * Mount `value` in a `ScrollRevealProvider` and give the `ScrollView`
 * `onScrollBeginDrag`.
 */
export function useScrollRevealFor(scrollRef: RefObject<ScrollView | null>): {
  value: ScrollReveal
  onScrollBeginDrag: () => void
} {
  const listeners = useRef(new Set<() => void>())
  const measure = useCallback(
    (target: View | null, onTop: (y: number) => void) => {
      const inner = scrollRef.current?.getInnerViewNode()
      if (!inner || !target) return
      target.measureLayout(
        inner,
        (_x, y) => onTop(y),
        () => undefined,
      )
    },
    [scrollRef],
  )
  const value = useMemo<ScrollReveal>(
    () => ({
      reveal: (target) =>
        measure(target, (y) =>
          scrollRef.current?.scrollTo({ y: Math.max(0, y - nativeSpace[4]), animated: false }),
        ),
      measure,
      onUserScroll: (listener) => {
        listeners.current.add(listener)
        return () => {
          listeners.current.delete(listener)
        }
      },
    }),
    [measure, scrollRef],
  )
  const onScrollBeginDrag = useCallback(() => {
    for (const listener of [...listeners.current]) listener()
  }, [])
  return { value, onScrollBeginDrag }
}
