import { useCallback } from 'react'
import { useProjects } from '../contexts/ProjectsContext'
import { projectShowsShellTab, type ShellTabKey } from '../utils/shellNav'
import type { ShellTabProjectFlags } from '../utils/shellNav'
import { useProjectViews } from './useProjectViews'

/**
 * Whether a notice about one of a project's tabs is for the person: not when the view the project
 * is shown in leaves that tab out. `projectId` absent reads the project they are in.
 */
export function useTabNoticeShown(): (tab: ShellTabKey, projectId?: string) => boolean {
  const { projects, activeProjectId } = useProjects()
  const { viewOf } = useProjectViews()
  return useCallback(
    (tab, projectId = activeProjectId ?? undefined) => {
      const project = projects.find((p) => p.id === projectId)
      return (
        !project ||
        projectShowsShellTab(tab, project.metadata as ShellTabProjectFlags, viewOf(project))
      )
    },
    [projects, activeProjectId, viewOf],
  )
}
