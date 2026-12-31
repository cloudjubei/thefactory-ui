import { useCallback, useMemo } from 'react'

import { projectViewChoice } from '../utils/projectView'
import type { ProjectView, ProjectViewFlags } from '../utils/projectViewTypes'
import { shellTabForProject, type ShellTabKey } from '../utils/shellNav'
import { useProjectViews, type ProjectViewProject } from './useProjectViews'

export type UseProjectViewSwitch = {
  /** Whether the sidebar shows the Dev / Template switch for the project. */
  offered: boolean
  view: ProjectView
  /** Picks a view; answers the tab to open when it hides the one on screen. */
  pick: (view: ProjectView) => ShellTabKey | undefined
}

/** The Dev / Template switch at the top of the sidebar, for the open project and tab. */
export function useProjectViewSwitch(
  project: ProjectViewProject,
  activeTab: ShellTabKey | undefined,
): UseProjectViewSwitch {
  const { viewOf, setView } = useProjectViews()
  const metadata = project?.metadata as ProjectViewFlags
  const projectId = project?.id
  const view = viewOf(project)
  const pick = useCallback<UseProjectViewSwitch['pick']>(
    (next) => {
      if (!projectId) return undefined
      setView(projectId, next)
      if (!activeTab) return undefined
      const tab = shellTabForProject(activeTab, metadata, next)
      return tab === activeTab || next === 'dev' ? undefined : tab
    },
    [projectId, metadata, activeTab, setView],
  )
  return useMemo(
    () => ({ offered: projectViewChoice(metadata) === 'switch', view, pick }),
    [metadata, view, pick],
  )
}
