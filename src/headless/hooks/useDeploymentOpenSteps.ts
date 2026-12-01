import { useCallback, useEffect, useState } from 'react'
import type { DeploymentRunView } from '../utils/deploymentTypes'
import type { DeploymentRunActions } from './useDeployments'

/**
 * Which steps of a run are open: the one it is at opens by itself, each as it
 * comes, and every open step's output is read and then streamed.
 */
export function useDeploymentOpenSteps(
  run: Pick<DeploymentRunView, 'id' | 'steps' | 'currentStepId'>,
  openStep: DeploymentRunActions['openStep'],
): { open: ReadonlySet<string>; toggle: (stepId: string) => void } {
  const [open, setOpen] = useState<ReadonlySet<string>>(
    () => new Set(run.currentStepId ? [run.currentStepId] : []),
  )
  const current = run.currentStepId

  useEffect(() => {
    if (current) setOpen((was) => (was.has(current) ? was : new Set([...was, current])))
  }, [current])

  useEffect(() => {
    for (const row of run.steps) {
      if (open.has(row.id) && row.attempt > 0) openStep(run.id, row.id, row.attempt)
    }
  }, [open, run.id, run.steps, openStep])

  const toggle = useCallback(
    (stepId: string) =>
      setOpen((was) => {
        const next = new Set(was)
        if (next.has(stepId)) next.delete(stepId)
        else next.add(stepId)
        return next
      }),
    [],
  )
  return { open, toggle }
}
