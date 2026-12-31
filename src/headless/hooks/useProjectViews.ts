import { useCallback, useMemo, useSyncExternalStore } from 'react'

import { useOptionalAppSettings } from '../contexts/AppSettingsContext'
import { projectViewOf } from '../utils/projectView'
import type { ProjectView, ProjectViewFlags } from '../utils/projectViewTypes'
import {
  pickedProjectView,
  pickProjectView,
  projectViewsVersion,
  subscribeProjectViews,
} from './projectViewStore'

/** A project as its view is read: its id and the metadata it carries. */
export type ProjectViewProject = { id: string; metadata?: object | null } | null | undefined

export type UseProjectViews = {
  /** The view a project is shown in; Dev for none. */
  viewOf: (project: ProjectViewProject) => ProjectView
  /** Picks a project's view for this person on this device; the screen changes at once. */
  setView: (projectId: string, view: ProjectView) => void
}

/** Which view each project is shown in — see `projectViewOf` — and the way to pick another. */
export function useProjectViews(): UseProjectViews {
  const storage = useOptionalAppSettings()?.storage
  const version = useSyncExternalStore(
    subscribeProjectViews,
    projectViewsVersion,
    projectViewsVersion,
  )

  const viewOf = useCallback<UseProjectViews['viewOf']>(
    (project) =>
      project
        ? projectViewOf(
            project.metadata as ProjectViewFlags,
            pickedProjectView(storage, project.id),
          )
        : 'dev',
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [storage, version],
  )
  const setView = useCallback<UseProjectViews['setView']>(
    (projectId, view) => pickProjectView(storage, projectId, view),
    [storage],
  )

  return useMemo(() => ({ viewOf, setView }), [viewOf, setView])
}
