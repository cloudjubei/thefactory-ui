import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type { ProjectRenameRecord } from 'thefactory-tools/types'
import { listProjectRenames, listProjects, type GetProjectResponse } from '../api/generated'
import { useApi } from '../api/ApiContext'
import { useAppSettings } from './AppSettingsContext'
import { useAuth } from '../api/AuthContext'
import { renameActiveProjectSelection, resolveActiveProjectSelection } from '../utils/activeProject'
import type { ActiveProjectSelection } from '../utils/activeProjectTypes'
import { visibleProjects } from '../utils/ownerTools'
import {
  moveProjectRenameStorage,
  projectRenameRecordKey,
  readProjectRenamed,
  renameProjectInList,
} from '../utils/projectRenameKeysUtils'
import type { ProjectRename, ProjectRenameListener } from '../utils/projectRenameKeysTypes'
import { pendingProjectRenames } from '../utils/projectRenameRouteUtils'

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
  /** Every finished project rename, oldest first: fetched at sign-in and on each reconnect, added to live. */
  projectRenames: ProjectRenameRecord[]
  /** True once the first rename-map fetch has settled, whether it succeeded or failed. */
  isRenamesLoaded: boolean
  /** Called with each rename this device moves its state for, live or caught up; returns the unsubscribe. */
  subscribeProjectRenamed: (listener: ProjectRenameListener) => () => void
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

  const [projectRenames, setProjectRenames] = useState<ProjectRenameRecord[]>([])
  const [isRenamesLoaded, setIsRenamesLoaded] = useState(false)
  const renameListenersRef = useRef(new Set<ProjectRenameListener>())
  const appliedRenamesRef = useRef(new Set<string>())
  const lastActiveProjectIdRef = useRef(settings.userPreferences.lastActiveProjectId)

  useEffect(() => {
    lastActiveProjectIdRef.current = settings.userPreferences.lastActiveProjectId
  }, [settings.userPreferences.lastActiveProjectId])

  const subscribeProjectRenamed = useCallback((listener: ProjectRenameListener) => {
    renameListenersRef.current.add(listener)
    return () => {
      renameListenersRef.current.delete(listener)
    }
  }, [])

  const applyProjectRename = useCallback(
    (rename: ProjectRename) => {
      moveProjectRenameStorage(storage, rename)
      setProjects((current) => renameProjectInList(current, rename))
      setSelection((current) => renameActiveProjectSelection(current, rename))
      if (lastActiveProjectIdRef.current === rename.fromId) {
        lastActiveProjectIdRef.current = rename.toId
        setUserPreferences({ lastActiveProjectId: rename.toId })
      }
      for (const listener of renameListenersRef.current) listener(rename)
    },
    [storage, setUserPreferences],
  )

  const fetchProjectRenames = useCallback(async () => {
    try {
      const { data } = await listProjectRenames({ throwOnError: true })
      setProjectRenames(data.renames)
    } catch (err) {
      console.warn('[ProjectsContext] listProjectRenames failed', err)
    } finally {
      setIsRenamesLoaded(true)
    }
  }, [])

  useEffect(() => {
    if (!token) return
    void fetchProjectRenames()
  }, [token, fetchProjectRenames])

  useEffect(() => ws.onReconnect(() => void fetchProjectRenames()), [ws, fetchProjectRenames])

  useEffect(
    () =>
      ws.on('projects:updated', (data: unknown) => {
        const rename = readProjectRenamed(data)
        if (rename) {
          const record = { ...rename, renamedAt: new Date().toISOString() }
          appliedRenamesRef.current.add(projectRenameRecordKey(record))
          applyProjectRename(rename)
          setProjectRenames((current) => [...current, record])
        }
        void refresh()
      }),
    [ws, refresh, applyProjectRename],
  )

  useEffect(() => {
    if (!isLoaded || loadError || !isRenamesLoaded) return
    const knownIds = new Set(allProjects.map((p) => p.id))
    for (const record of pendingProjectRenames(projectRenames, knownIds)) {
      const key = projectRenameRecordKey(record)
      if (appliedRenamesRef.current.has(key)) continue
      appliedRenamesRef.current.add(key)
      applyProjectRename({ fromId: record.fromId, toId: record.toId })
    }
  }, [isLoaded, loadError, isRenamesLoaded, allProjects, projectRenames, applyProjectRename])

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
      projectRenames,
      isRenamesLoaded,
      subscribeProjectRenamed,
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
      projectRenames,
      isRenamesLoaded,
      subscribeProjectRenamed,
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
