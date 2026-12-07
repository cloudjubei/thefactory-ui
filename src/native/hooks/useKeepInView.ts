import { useEffect, type RefObject } from 'react'
import type { View } from 'react-native'

import {
  isKeepingInView,
  keepInViewOnLayout,
  keepInViewStart,
  keepInViewStopped,
} from '../../headless/utils/keepInView'
import { KEEP_IN_VIEW_POLL_MS } from '../../headless/utils/keepInViewConstants'
import { useScrollReveal } from '../compound/ScrollRevealContext'

/**
 * Native peer of web's `useKeepInView`: bring a view into view through the
 * screen's `ScrollRevealProvider`, then keep it there while the layout above
 * settles, until the person scrolls or the settle window ends.
 */
export function useKeepInView(ref: RefObject<View | null>, active: boolean): void {
  const { reveal, measure, onUserScroll } = useScrollReveal()
  useEffect(() => {
    if (!active || !reveal) return
    reveal(ref.current)
    let state = keepInViewStart(Date.now())
    measure?.(ref.current, (y) => {
      state = { ...state, top: y }
    })
    const timer = setInterval(() => {
      if (!isKeepingInView(state, Date.now())) return done()
      measure?.(ref.current, (y) => {
        const next = keepInViewOnLayout(state, Date.now(), y)
        state = next.state
        if (next.rescroll) reveal(ref.current)
      })
    }, KEEP_IN_VIEW_POLL_MS)
    const unlisten = onUserScroll?.(() => {
      state = keepInViewStopped(state)
      done()
    })
    function done() {
      clearInterval(timer)
      unlisten?.()
    }
    return done
  }, [ref, active, reveal, measure, onUserScroll])
}
