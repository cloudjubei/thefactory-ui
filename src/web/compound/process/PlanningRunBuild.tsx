import { useMemo } from 'react'
import type { ProcessRun } from 'thefactory-tools/types'

import { planningRunBuildOf, useProcessRuns, type ProcessRunListRequest } from '../../../headless'
import PlanApprovedLine from './PlanApprovedLine'

export type PlanningRunBuildProps = {
  /** The planning run whose page this is. */
  run: Pick<ProcessRun, 'id' | 'ledger'> & { projectId: string; storyId: string }
  /** Open the run building the plan; the line only says where without it. */
  onOpenRun?: (runId: string, projectId: string | undefined) => void
}

/**
 * On a planning run's page, once its plan was approved: "Plan approved ·
 * building in “<run>”" and Open, read from its story's runs. Nothing while no
 * run builds it. Never opens the build by itself. Native peer:
 * `native/compound/process/PlanningRunBuild`.
 */
export default function PlanningRunBuild({ run, onOpenRun }: PlanningRunBuildProps) {
  const request = useMemo(
    (): ProcessRunListRequest => ({
      scope: { kind: 'project', projectId: run.projectId },
      filter: { storyId: run.storyId },
    }),
    [run.projectId, run.storyId],
  )
  const { runs } = useProcessRuns(request)
  const view = planningRunBuildOf(runs, run)
  if (!view) return null
  return (
    <div className="mx-3 mt-3">
      <PlanApprovedLine
        view={view}
        {...(onOpenRun ? { onOpenRun: () => onOpenRun(view.runId, view.projectId) } : {})}
      />
    </div>
  )
}
