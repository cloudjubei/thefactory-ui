import { useEffect, type RefObject } from 'react'

import {
  isKeepingInView,
  keepInViewOnLayout,
  keepInViewStart,
  keepInViewStopped,
} from '../../headless/utils/keepInView'
import { KEEP_IN_VIEW_SETTLE_MS } from '../../headless/utils/keepInViewConstants'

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
 * it settles — sections that finish loading and grow — re-scrolling each time
 * it moves, until the person scrolls or the settle window ends.
 */
export function useKeepInView(ref: RefObject<HTMLElement | null>, active: boolean): void {
  useEffect(() => {
    const element = ref.current
    if (!active || !element) return
    const container = scrollContainerOf(element)
    const go = () => element.scrollIntoView({ block: 'start' })
    go()
    element.focus({ preventScroll: true })
    let state = keepInViewStart(Date.now(), topIn(element, container))
    const observer = new ResizeObserver(() => {
      const next = keepInViewOnLayout(state, Date.now(), topIn(element, container))
      state = next.state
      if (next.rescroll) go()
    })
    observer.observe(container)
    for (const child of Array.from(container.children)) observer.observe(child)
    const stop = () => {
      state = keepInViewStopped(state)
      done()
    }
    const target: EventTarget = container === document.documentElement ? window : container
    for (const name of USER_SCROLL_EVENTS) target.addEventListener(name, stop, { passive: true })
    const timer = window.setTimeout(() => {
      if (!isKeepingInView(state, Date.now())) done()
    }, KEEP_IN_VIEW_SETTLE_MS + 50)
    function done() {
      observer.disconnect()
      window.clearTimeout(timer)
      for (const name of USER_SCROLL_EVENTS) target.removeEventListener(name, stop)
    }
    return done
  }, [ref, active])
}
