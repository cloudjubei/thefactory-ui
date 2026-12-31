import { useLayoutEffect, type KeyboardEvent, type RefObject } from 'react'

const REACHED = 'button:not([disabled]), select:not([disabled]), input:not([disabled])'
const STEPS: Readonly<Record<string, number>> = { ArrowDown: 1, ArrowUp: -1 }

const reachedIn = (menu: HTMLElement): HTMLElement[] => [
  ...menu.querySelectorAll<HTMLElement>(REACHED),
]

/**
 * The keyboard in a menu that floats over the page: it opens with the focus on
 * its first entry, the arrow keys, Home, End and Tab go round in it, and once it
 * is gone what opened it has the focus again. Drawn while the menu is, by the
 * component that goes with it; `isDrawn` for one that is placed first.
 */
export function useMenuKeys(
  menuRef: RefObject<HTMLElement | null>,
  opener: HTMLElement | null,
  isDrawn = true,
): (e: KeyboardEvent) => void {
  useLayoutEffect(() => {
    const menu = menuRef.current
    if (!isDrawn || !menu) return
    reachedIn(menu)[0]?.focus({ preventScroll: true })
    return () => {
      if (menu.contains(document.activeElement)) opener?.focus({ preventScroll: true })
    }
  }, [menuRef, opener, isDrawn])

  return (e) => {
    const menu = menuRef.current
    const isInField = (e.target as HTMLElement).tagName !== 'BUTTON'
    const isTab = e.key === 'Tab'
    const step = isTab ? (e.shiftKey ? -1 : 1) : STEPS[e.key]
    const isEnd = e.key === 'Home' || e.key === 'End'
    if (!menu || (step === undefined && !isEnd) || (isInField && !isTab)) return
    e.preventDefault()
    e.stopPropagation()
    const reached = reachedIn(menu)
    const at = reached.indexOf(document.activeElement as HTMLElement)
    const from = at < 0 && step === -1 ? 0 : at
    const next = isEnd ? (e.key === 'Home' ? 0 : -1) : from + (step ?? 0)
    reached.at(next % reached.length)?.focus()
  }
}
