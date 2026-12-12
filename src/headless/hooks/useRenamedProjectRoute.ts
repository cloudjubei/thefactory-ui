import { useMemo } from 'react'
import { useProjects } from '../contexts/ProjectsContext'
import { renamedProjectRoute } from '../utils/projectRenameRouteUtils'
import type { ProjectRenameRoute } from '../utils/projectRenameRouteTypes'

/**
 * What a host does with the route it is on (path, query and hash): show it, wait for the rename
 * map while it names a project that is not listed, or replace it with the same route under the
 * project's new id. Each host wires it to its own router.
 */
export function useRenamedProjectRoute(url: string): ProjectRenameRoute {
  const { isLoaded, loadError, allProjects, isRenamesLoaded, projectRenames } = useProjects()
  const knownIds = useMemo(() => new Set(allProjects.map((p) => p.id)), [allProjects])
  return useMemo(
    () =>
      renamedProjectRoute(url, {
        projectsLoaded: isLoaded && !loadError,
        renamesLoaded: isRenamesLoaded,
        knownIds,
        renames: projectRenames,
      }),
    [url, isLoaded, loadError, isRenamesLoaded, knownIds, projectRenames],
  )
}
