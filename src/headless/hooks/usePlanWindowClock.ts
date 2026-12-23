import { useEffect, useState } from 'react'

import { planWindowNextReset } from '../utils/planWindowUsage'
import { PLAN_WINDOW_CLOCK_MAX_DELAY_MS } from '../utils/planWindowUsageConstants'
import type { PlanWindowUsage } from '../utils/planWindowUsageTypes'

/**
 * The time plan-window chips are read against: `fixedNow` when given, else the clock at each
 * render, with the component drawn again the moment the earliest of `windows` still ahead resets,
 * so a window that resets while it is on screen shows as reset. One timer at a time, held within
 * the longest delay a timer keeps, and cleared on unmount or when that earliest reset changes.
 */
export function usePlanWindowClock(windows: readonly PlanWindowUsage[], fixedNow?: number): number {
  const [tick, setTick] = useState(0)
  const now = fixedNow ?? Date.now()
  const next = fixedNow === undefined ? planWindowNextReset(windows, now) : undefined
  useEffect(() => {
    if (next === undefined) return
    const timer = setTimeout(
      () => setTick((n) => n + 1),
      Math.min(PLAN_WINDOW_CLOCK_MAX_DELAY_MS, next - Date.now()),
    )
    return () => clearTimeout(timer)
  }, [next, tick])
  return now
}
