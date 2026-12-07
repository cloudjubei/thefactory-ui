import { useCallback, useEffect, useMemo, useState } from 'react'
import type { ResourceLink, ToolsListing } from 'thefactory-tools/types'

import {
  connectGroupToolsRemote,
  connectProjectToolsRemote,
  listGroupToolFiles,
  listProjectToolFiles,
  listStories,
  readGroupToolFile,
  readProjectToolFile,
  type GetProjectResponse,
  type GetStoryResponse,
  type ToolsFileRead,
} from '../api/generated'
import { useApi } from '../api/ApiContext'
import { useAuth } from '../api/AuthContext'
import { extractErrorMessage } from '../api/errorMessage'
import { useProjectsOptional } from '../contexts/ProjectsContext'
import { useOptionalProjectsGroups } from '../contexts/ProjectsGroupsContext'
import {
  isToolsProject,
  ownerToolsLabel,
  projectRefView,
  toolsProjectOf,
  toolsRemoteInitial,
  toolsRemoteNext,
  toolsRemoteUrlOf,
  toolsTreeRoots,
} from '../utils/ownerTools'
import { OWNER_TOOLS_COPY, TOOLS_REMOTE_COPY } from '../utils/ownerToolsConstants'
import { resolveResourceNav, type ResourceNav } from '../utils/resourceNav'
import type {
  ProcessRunHome,
  ToolsOwner,
  ToolsRemoteEvent,
  ToolsRemoteView,
  ToolsTreeRoot,
} from '../utils/ownerToolsTypes'
import { wsEventConcernsProject } from '../utils/wsEventProject'

export type UseOwnerTools = {
  /** The owner's tools project, once something was saved in its tools. */
  toolsProject: GetProjectResponse | undefined
  /** "Acme web Tools" / "Acme group tools". */
  label: string
  /** The remote the tools push to after each merge, once connected. */
  remoteUrl: string | undefined
}

/**
 * An owner's tools as the projects list knows them: whether they exist, what
 * they are called, and their remote. Read from the list already held, so it
 * shows at once and follows every `projects:updated`.
 */
export function useOwnerTools(owner: ToolsOwner | undefined): UseOwnerTools {
  const projects = useProjectsOptional()
  const groups = useOptionalProjectsGroups()
  const allProjects = projects?.allProjects
  const ownerTitle = !owner
    ? ''
    : 'projectId' in owner
      ? (allProjects?.find((p) => p.id === owner.projectId)?.title ?? owner.projectId)
      : (groups?.getGroupById(owner.groupId)?.title ?? owner.groupId)
  return useMemo(() => {
    const toolsProject = owner ? toolsProjectOf(allProjects, owner) : undefined
    return {
      toolsProject,
      label: owner ? ownerToolsLabel(owner, ownerTitle, toolsProject) : '',
      remoteUrl: toolsRemoteUrlOf(toolsProject),
    }
  }, [owner, allProjects, ownerTitle])
}

export type UseToolsFiles = {
  isLoaded: boolean
  error: string | undefined
  /** Each owner's tools to browse, the project's before the group's. */
  roots: ToolsTreeRoot[]
  refresh: () => Promise<void>
}

/**
 * The tools files a project or a group can use: a project lists its own and
 * then its group's, a group only its own. Re-read on every save
 * (`projects:updated`). Nothing is read without an owner.
 */
export function useToolsFiles(owner: ToolsOwner | undefined): UseToolsFiles {
  const { token } = useAuth()
  const { ws } = useApi()
  const allProjects = useProjectsOptional()?.allProjects
  const [listing, setListing] = useState<ToolsListing | undefined>(undefined)
  const [isLoaded, setIsLoaded] = useState(false)
  const [error, setError] = useState<string | undefined>(undefined)
  const projectId = owner && 'projectId' in owner ? owner.projectId : undefined
  const groupId = owner && 'groupId' in owner ? owner.groupId : undefined

  const refresh = useCallback(async () => {
    if (!projectId && !groupId) return
    try {
      const { data } = projectId
        ? await listProjectToolFiles({ path: { projectId }, throwOnError: true })
        : await listGroupToolFiles({ path: { groupId: groupId ?? '' }, throwOnError: true })
      setListing(data)
      setError(undefined)
    } catch (err) {
      setError(extractErrorMessage(err, OWNER_TOOLS_COPY.noFiles))
    } finally {
      setIsLoaded(true)
    }
  }, [projectId, groupId])

  useEffect(() => {
    setListing(undefined)
    setIsLoaded(false)
    if (!token) return
    void refresh()
  }, [token, refresh])

  useEffect(() => ws.on('projects:updated', () => void refresh()), [ws, refresh])

  const roots = useMemo(() => toolsTreeRoots(listing, allProjects), [listing, allProjects])
  return { isLoaded, error, roots, refresh }
}

export type UseToolsFile = {
  isLoaded: boolean
  file: ToolsFileRead | undefined
  error: string | undefined
}

/** One file of an owner's tools, read from its main. Nothing is read without a path. */
export function useToolsFile(
  owner: ToolsOwner | undefined,
  path: string | undefined,
): UseToolsFile {
  const { token } = useAuth()
  const [file, setFile] = useState<ToolsFileRead | undefined>(undefined)
  const [isLoaded, setIsLoaded] = useState(false)
  const [error, setError] = useState<string | undefined>(undefined)
  const projectId = owner && 'projectId' in owner ? owner.projectId : undefined
  const groupId = owner && 'groupId' in owner ? owner.groupId : undefined

  useEffect(() => {
    setFile(undefined)
    setError(undefined)
    setIsLoaded(false)
    if (!token || !path || (!projectId && !groupId)) return
    let live = true
    const read = projectId
      ? readProjectToolFile({ path: { projectId }, query: { path }, throwOnError: true })
      : readGroupToolFile({ path: { groupId: groupId ?? '' }, query: { path }, throwOnError: true })
    read
      .then(({ data }) => {
        if (live) setFile(data)
      })
      .catch((err: unknown) => {
        if (live) setError(extractErrorMessage(err, OWNER_TOOLS_COPY.readError))
      })
      .finally(() => {
        if (live) setIsLoaded(true)
      })
    return () => {
      live = false
    }
  }, [token, projectId, groupId, path])

  return { isLoaded, file, error }
}

export type UseToolsRemote = {
  view: ToolsRemoteView
  /** Open the form, cancel it, or type into it. */
  dispatch: (event: Extract<ToolsRemoteEvent, { type: 'open' | 'cancel' | 'edit' }>) => void
  /** Connect the URL in the form: shown connected at once, taken back to the form if refused. */
  submit: () => void
}

/**
 * Connecting an owner's tools to a git remote. Optimistic: a submit shows the
 * remote connected at once and the backend's refusal takes it back to the
 * form, with the URL kept and the backend's words for why.
 */
export function useToolsRemote(owner: ToolsOwner | undefined): UseToolsRemote {
  const { remoteUrl } = useOwnerTools(owner)
  const { refresh } = useProjectsOptional() ?? {}
  const [view, setView] = useState<ToolsRemoteView>(() => toolsRemoteInitial(remoteUrl))
  const projectId = owner && 'projectId' in owner ? owner.projectId : undefined
  const groupId = owner && 'groupId' in owner ? owner.groupId : undefined

  useEffect(() => {
    setView((now) => toolsRemoteNext(now, { type: 'loaded', url: remoteUrl }))
  }, [remoteUrl])

  const dispatch = useCallback<UseToolsRemote['dispatch']>(
    (event) => setView((now) => toolsRemoteNext(now, event)),
    [],
  )

  const submit = useCallback(() => {
    if (view.kind !== 'form' || (!projectId && !groupId)) return
    const url = view.url.trim()
    if (!url) return
    setView((now) => toolsRemoteNext(now, { type: 'submit' }))
    const connect = projectId
      ? connectProjectToolsRemote({ path: { projectId }, body: { url }, throwOnError: true })
      : connectGroupToolsRemote({
          path: { groupId: groupId ?? '' },
          body: { url },
          throwOnError: true,
        })
    connect
      .then(({ data }) => {
        setView((now) => toolsRemoteNext(now, { type: 'connected', url: data.remoteUrl }))
        void refresh?.()
      })
      .catch((err: unknown) => {
        setView((now) =>
          toolsRemoteNext(now, {
            type: 'refused',
            url,
            error: extractErrorMessage(err, TOOLS_REMOTE_COPY.failed),
          }),
        )
      })
  }, [view, projectId, groupId, refresh])

  return { view, dispatch, submit }
}

export type UseToolsStories = {
  isLoaded: boolean
  stories: GetStoryResponse[]
}

/** The stories of a tools project, kept fresh on its story events. Nothing before it exists. */
export function useToolsStories(toolsProjectId: string | undefined): UseToolsStories {
  const { token } = useAuth()
  const { ws } = useApi()
  const [stories, setStories] = useState<GetStoryResponse[]>([])
  const [isLoaded, setIsLoaded] = useState(false)

  const refresh = useCallback(async () => {
    if (!toolsProjectId) return
    try {
      const { data } = await listStories({
        path: { projectId: toolsProjectId },
        throwOnError: true,
      })
      setStories((data ?? []) as GetStoryResponse[])
    } catch {
      setStories([])
    } finally {
      setIsLoaded(true)
    }
  }, [toolsProjectId])

  useEffect(() => {
    setStories([])
    setIsLoaded(false)
    if (!token) return
    void refresh()
  }, [token, refresh])

  useEffect(
    () =>
      ws.on('stories:updated', (data: unknown) => {
        if (toolsProjectId && wsEventConcernsProject(data, toolsProjectId)) void refresh()
      }),
    [ws, refresh, toolsProjectId],
  )

  return { isLoaded, stories }
}

/** The ids of every tools project: what a row checks to wear the tools chip. */
export function useToolsProjectIds(): ReadonlySet<string> {
  const allProjects = useProjectsOptional()?.allProjects
  return useMemo(
    () => new Set((allProjects ?? []).filter(isToolsProject).map((project) => project.id)),
    [allProjects],
  )
}

/**
 * `resolveResourceNav` with every project known, so a link into an owner's
 * tools opens in the owner. What a host's resource navigation calls.
 */
export function useResolveResourceNav(): (link: ResourceLink) => ResourceNav {
  const allProjects = useProjectsOptional()?.allProjects
  return useCallback((link: ResourceLink) => resolveResourceNav(link, allProjects), [allProjects])
}

/** How a project is named where it is shown: its title, an owner's tools with the wrench. */
export function useProjectRef(projectId: string): ProcessRunHome {
  const allProjects = useProjectsOptional()?.allProjects
  return useMemo(() => projectRefView(projectId, allProjects), [projectId, allProjects])
}
