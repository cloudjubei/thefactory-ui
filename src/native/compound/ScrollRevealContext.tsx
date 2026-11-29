import { createContext, useContext, type ReactNode } from 'react'
import type { ScrollReveal } from './scrollRevealTypes'

const EMPTY: ScrollReveal = {}

const ScrollRevealContext = createContext<ScrollReveal>(EMPTY)

/**
 * Hands the views inside a scrolling screen the way to bring themselves into
 * view. Mounted by the screen that owns the `ScrollView`.
 */
export function ScrollRevealProvider({
  value,
  children,
}: {
  value: ScrollReveal
  children: ReactNode
}) {
  return <ScrollRevealContext.Provider value={value}>{children}</ScrollRevealContext.Provider>
}

/** The screen's {@link ScrollReveal}; empty when none is mounted. */
export function useScrollReveal(): ScrollReveal {
  return useContext(ScrollRevealContext)
}
