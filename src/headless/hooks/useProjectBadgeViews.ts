import { useCallback, useMemo } from 'react'
import type { ProcessRunSummary } from 'thefactory-tools/types'

import { useProjectsOptional } from '../contexts/ProjectsContext'
import { finishedRunCount } from '../utils/badgeView'
import type { ProjectBadgeView } from '../utils/badgeViewTypes'
import type { ProjectViewFlags } from '../utils/projectViewTypes'
import { useProjectViews } from './useProjectViews'

const DEV: ProjectBadgeView = { view: 'dev', metadata: undefined, finishedRuns: 0 }

/**
 * The view each project's badges are counted for, with its runs that finished
 * since its App was last opened. Every client's `useBadgeCounts` reads it for
 * the open project's tabs (`useBadgeCountsCore`) and for each project's row
 * (`badgeStateInView`).
 */
export function useProjectBadgeViews(
  runs: readonly ProcessRunSummary[],
): (projectId: string | undefined, openedIso: string | undefined) => ProjectBadgeView {
  const projects = useProjectsOptional()?.allProjects
  const { viewOf } = useProjectViews()
  const byId = useMemo(() => new Map(projects?.map((p) => [p.id, p])), [projects])
  return useCallback(
    (projectId, openedIso) => {
      const project = projectId ? byId.get(projectId) : undefined
      if (!project || viewOf(project) === 'dev') return DEV
      return {
        view: 'template',
        metadata: project.metadata as ProjectViewFlags,
        finishedRuns: finishedRunCount(runs, project.id, openedIso),
      }
    },
    [byId, viewOf, runs],
  )
}
