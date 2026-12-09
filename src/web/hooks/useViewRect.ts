import { useLayoutEffect, useState } from 'react'
import type { ScreenshotPixelRect } from '../../headless/utils/screenshotAnnotationTypes'

const sameRect = (a: ScreenshotPixelRect | null, b: ScreenshotPixelRect) =>
  !!a && a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height

/**
 * Where `element` sits in the window, in its points, kept current as it resizes, anything scrolls
 * or the window resizes; null without an element. For drawing something fixed over it, above
 * whatever else the page has open.
 */
export function useViewRect(element: Element | null): ScreenshotPixelRect | null {
  const [rect, setRect] = useState<ScreenshotPixelRect | null>(null)
  useLayoutEffect(() => {
    if (!element) {
      setRect(null)
      return
    }
    const measure = () => {
      const box = element.getBoundingClientRect()
      const next = { x: box.left, y: box.top, width: box.width, height: box.height }
      setRect((current) => (sameRect(current, next) ? current : next))
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    window.addEventListener('resize', measure)
    window.addEventListener('scroll', measure, true)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', measure)
      window.removeEventListener('scroll', measure, true)
    }
  }, [element])
  return rect
}
