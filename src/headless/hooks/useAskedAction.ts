import { useState } from 'react'

import type { GroupPlanAction, GroupPlanActionView } from '../utils/groupPlanGateTypes'

/**
 * The plan action whose question is open, until what it asks is no longer the
 * same: then it closes, and does not open again by itself.
 */
export function useAskedAction(
  actions: readonly GroupPlanActionView[],
  initial: GroupPlanAction | undefined,
): {
  asking: GroupPlanActionView | undefined
  ask: (action: GroupPlanAction | undefined) => void
} {
  const askedOf = (action: GroupPlanAction | undefined) =>
    JSON.stringify(actions.find((a) => a.action === action)?.confirm)
  const at = (action: GroupPlanAction | undefined) => ({ action, asked: askedOf(action) })
  const [opened, setOpened] = useState(() => at(initial))
  const ask = (action: GroupPlanAction | undefined) => setOpened(at(action))
  const changed = opened.asked !== askedOf(opened.action)
  if (changed) ask(undefined)
  const asking = changed ? undefined : actions.find((a) => a.action === opened.action && a.confirm)
  return { asking, ask }
}
