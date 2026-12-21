const listeners = new Set<() => void>()

/**
 * Something this device did changes what Usage shows — a sign-in's plan saved —
 * and the backend broadcasts nothing for it: every usage view reads again.
 */
export function announceUsageChange(): void {
  for (const listener of [...listeners]) listener()
}

/** Called on each {@link announceUsageChange}. Returns the unsubscribe. */
export function onUsageChange(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
