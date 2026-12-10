import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { listProjects, type GetProjectResponse } from '../api/generated'
import { useApi } from '../api/ApiContext'
import { useAppSettings } from './AppSettingsContext'
import { useAuth } from '../api/AuthContext'
import { renameActiveProjectSelection, resolveActiveProjectSelection } from '../utils/activeProject'
import type { ActiveProjectSelection } from '../utils/activeProjectTypes'
import { visibleProjects } from '../utils/ownerTools'
import {
  moveProjectRenameStorage,
  readProjectRenamed,
  renameProjectInList,
} from '../utils/projectRenameKeysUtils'

export type ProjectsContextValue = {
  /** True once the first fetch has completed, whether it succeeded or failed. */
  isLoaded: boolean
  /** Set to the last fetch error; cleared on the next successful refresh. */
  loadError: Error | null
  /** The projects a person sees: tools projects are left out, they show only inside their owner. */
  projects: GetProjectResponse[]
  /** Every project, tools projects too: for looking one up by id, never for a list. */
  allProjects: GetProjectResponse[]
  activeProjectId: string | undefined
  activeProject: GetProjectResponse | undefined
  setActiveProjectId: (id: string | undefined) => void
  /** Force a refetch — used by mutation flows until WS invalidation is reliable. */
  refresh: () => Promise<void>
}

/** Exported so the design playground can paint fixed project lists without a fetch. */
export const ProjectsContext = createContext<ProjectsContextValue | null>(null)

export function ProjectsProvider({ children }: { children: ReactNode }) {
  const { token } = useAuth()
  const { ws } = useApi()
  const { settings, storage, setUserPreferences } = useAppSettings()

  const [allProjects, setProjects] = useState<GetProjectResponse[]>([])
  const projects = useMemo(() => visibleProjects(allProjects), [allProjects])
  const [isLoaded, setIsLoaded] = useState(false)
  const [loadError, setLoadError] = useState<Error | null>(null)
  const [selection, setSelection] = useState<ActiveProjectSelection>(() => ({
    id: settings.userPreferences.lastActiveProjectId,
  }))
  const activeProjectId = selection.id

  const refresh = useCallback(async () => {
    try {
      const { data } = await listProjects({ throwOnError: true })
      setProjects(data)
      setLoadError(null)
    } catch (err) {
      setLoadError(err instanceof Error ? err : new Error(String(err)))
    } finally {
      setIsLoaded(true)
    }
  }, [])

  useEffect(() => {
    if (!token) return
    void refresh()
  }, [token, refresh])

  const lastActiveProjectId = settings.userPreferences.lastActiveProjectId

  useEffect(
    () =>
      ws.on('projects:updated', (data: unknown) => {
        const rename = readProjectRenamed(data)
        if (rename) {
          moveProjectRenameStorage(storage, rename)
          setProjects((current) => renameProjectInList(current, rename))
          setSelection((current) => renameActiveProjectSelection(current, rename))
          if (lastActiveProjectId === rename.fromId) {
            setUserPreferences({ lastActiveProjectId: rename.toId })
          }
        }
        void refresh()
      }),
    [ws, refresh, storage, lastActiveProjectId, setUserPreferences],
  )

  // If the active id no longer matches a project, fall back to the most recently
  // updated one until it is listed again. Only runs after the first load has completed.
  useEffect(() => {
    if (!isLoaded) return
    setSelection((current) => resolveActiveProjectSelection(current, projects))
  }, [isLoaded, projects, selection])

  const selectProject = useCallback(
    (id: string | undefined) => {
      setSelection({ id })
      setUserPreferences({ lastActiveProjectId: id })
    },
    [setUserPreferences],
  )

  const activeProject = useMemo(
    () => projects.find((p) => p.id === activeProjectId),
    [projects, activeProjectId],
  )

  const value = useMemo<ProjectsContextValue>(
    () => ({
      isLoaded,
      loadError,
      projects,
      allProjects,
      activeProjectId,
      activeProject,
      setActiveProjectId: selectProject,
      refresh,
    }),
    [
      isLoaded,
      loadError,
      projects,
      allProjects,
      activeProjectId,
      activeProject,
      selectProject,
      refresh,
    ],
  )

  return <ProjectsContext.Provider value={value}>{children}</ProjectsContext.Provider>
}

export function useProjects(): ProjectsContextValue {
  const ctx = useContext(ProjectsContext)
  if (!ctx) throw new Error('useProjects must be used within ProjectsProvider')
  return ctx
}

/** The projects, or `null` outside a `ProjectsProvider` — for a surface that only enriches with them. */
export function useProjectsOptional(): ProjectsContextValue | null {
  return useContext(ProjectsContext)
}

export function useActiveProject() {
  const { activeProjectId, activeProject } = useProjects()
  return { projectId: activeProjectId, project: activeProject }
}
