import { useEffect, type RefObject } from 'react'

import {
  isKeepingInView,
  keepInViewOnLayout,
  keepInViewStart,
  keepInViewStopped,
} from '../../headless/utils/keepInView'
import { KEEP_IN_VIEW_POLL_MS } from '../../headless/utils/keepInViewConstants'

const USER_SCROLL_EVENTS = ['wheel', 'touchstart', 'pointerdown', 'keydown'] as const

function scrollContainerOf(element: HTMLElement): HTMLElement {
  for (let at = element.parentElement; at; at = at.parentElement) {
    const { overflowY } = getComputedStyle(at)
    if ((overflowY === 'auto' || overflowY === 'scroll') && at.scrollHeight > at.clientHeight) {
      return at
    }
  }
  return (document.scrollingElement as HTMLElement | null) ?? document.documentElement
}

function topIn(element: HTMLElement, container: HTMLElement): number {
  return (
    element.getBoundingClientRect().top -
    container.getBoundingClientRect().top +
    container.scrollTop
  )
}

/**
 * Scroll to a view and focus it, then keep it in view while the layout above
 * it keeps moving — sections that finish loading and grow — re-scrolling each
 * time it moves, until it has been still a quiet while, the person scrolls, or
 * the hard cap is reached. Looked at whenever a box around it resizes, and on
 * a poll for changes none reports. Its scroll container is looked up at each
 * look: on a cold open the one it ends up in may not scroll yet.
 */
export function useKeepInView(ref: RefObject<HTMLElement | null>, active: boolean): void {
  useEffect(() => {
    const element = ref.current
    if (!active || !element) return
    const go = () => element.scrollIntoView({ block: 'start' })
    const topNow = () => topIn(element, scrollContainerOf(element))
    go()
    element.focus({ preventScroll: true })
    let state = keepInViewStart(Date.now(), topNow())
    const look = () => {
      if (!isKeepingInView(state, Date.now())) return done()
      const next = keepInViewOnLayout(state, Date.now(), topNow())
      state = next.state
      if (next.rescroll) go()
    }
    const observer = new ResizeObserver(look)
    for (let at = element.parentElement; at; at = at.parentElement) observer.observe(at)
    const stop = () => {
      state = keepInViewStopped(state)
      done()
    }
    for (const name of USER_SCROLL_EVENTS) {
      window.addEventListener(name, stop, { passive: true, capture: true })
    }
    const timer = window.setInterval(look, KEEP_IN_VIEW_POLL_MS)
    function done() {
      observer.disconnect()
      window.clearInterval(timer)
      for (const name of USER_SCROLL_EVENTS) {
        window.removeEventListener(name, stop, { capture: true })
      }
    }
    return done
  }, [ref, active])
}
