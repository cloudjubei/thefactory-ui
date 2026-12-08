import { useCallback, useMemo, useRef, type RefObject } from 'react'

import { nativeSpace } from '../../tokens/native'
import type { RevealScroller, RevealTarget, ScrollReveal } from '../compound/scrollRevealTypes'

/**
 * A screen's `ScrollReveal` for its `ScrollView`: bring a view into view,
 * measure where it is, and tell who listens when the person starts to scroll.
 * Views are measured against the scrolled content's own view
 * (`getInnerViewRef`), which the new architecture's `measureLayout` can
 * measure against, unlike `getInnerViewNode`'s node number. Mount `value` in a
 * `ScrollRevealProvider` and give the `ScrollView` `onScrollBeginDrag`.
 */
export function useScrollRevealFor(
  scrollRef: RefObject<RevealScroller | null>,
  { animated = false }: { animated?: boolean } = {},
): {
  value: ScrollReveal
  onScrollBeginDrag: () => void
} {
  const listeners = useRef(new Set<() => void>())
  const measure = useCallback(
    (target: RevealTarget | null, onTop: (y: number) => void) => {
      const inner = scrollRef.current?.getInnerViewRef?.()
      if (!inner || !target) return
      target.measureLayout(
        inner as never,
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
          scrollRef.current?.scrollTo({ y: Math.max(0, y - nativeSpace[4]), animated }),
        ),
      measure,
      onUserScroll: (listener) => {
        listeners.current.add(listener)
        return () => {
          listeners.current.delete(listener)
        }
      },
    }),
    [measure, scrollRef, animated],
  )
  const onScrollBeginDrag = useCallback(() => {
    for (const listener of [...listeners.current]) listener()
  }, [])
  return { value, onScrollBeginDrag }
}
