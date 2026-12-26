import { useState } from 'react'
import type { ProcessRun } from 'thefactory-tools/types'

import { useProcessRun } from './useProcessRun'

/**
 * The run whose manager looks after `run`, kept live: itself at the top level,
 * else the top-level run above a nested or variant one, however far up — the
 * one that keeps the limits and that a raise is judged on. `undefined` until
 * it is read.
 */
export function useProcessRunManagerHolder(run: ProcessRun | undefined): ProcessRun | undefined {
  const parentId = run?.parentRunId
  const [climb, setClimb] = useState({ from: parentId, at: parentId })
  if (climb.from !== parentId) setClimb({ from: parentId, at: parentId })
  const at = climb.from === parentId ? climb.at : parentId
  const { run: above } = useProcessRun(at)
  if (above?.parentRunId && above.id === at) setClimb({ from: parentId, at: above.parentRunId })
  if (!parentId) return run
  return above && !above.parentRunId ? above : undefined
}
