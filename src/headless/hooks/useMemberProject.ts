import { useEffect } from 'react'
import { useProjects } from '../contexts/ProjectsContext'

/**
 * Open a group's member as the project its tab shows, the way the project's own tab does: the
 * member becomes the active project, so every project screen reused inside the group reads it.
 * True once it is.
 */
export function useMemberProject(projectId: string | undefined): boolean {
  const { projects, activeProjectId, setActiveProjectId } = useProjects()
  const known = !!projectId && projects.some((p) => p.id === projectId)

  useEffect(() => {
    if (known && projectId !== activeProjectId) setActiveProjectId(projectId)
  }, [known, projectId, activeProjectId, setActiveProjectId])

  return known && projectId === activeProjectId
}
