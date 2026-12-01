import { useCallback, useMemo, useState, useSyncExternalStore } from 'react'
import { useReferenceRendering } from '../contexts/ReferenceRenderingContext'
import { useProjects } from '../contexts/ProjectsContext'
import { useProjectsGroups } from '../contexts/ProjectsGroupsContext'
import type { SlackConnectionView } from '../utils/colleagueReviewSourceTypes'
import {
  slackThreadKnowledgeView,
  slackThreadProjects,
  slackThreadStartLink,
} from '../utils/slackThreadKnowledge'
import type {
  SlackThreadAction,
  SlackThreadKnowledgeView,
} from '../utils/slackThreadKnowledgeTypes'
import { SlackThreadKnowledgeStore } from './slackThreadKnowledgeStore'

export type UseSlackThreadKnowledge = {
  view: SlackThreadKnowledgeView
  setLink: (link: string) => void
  setProjectId: (projectId: string) => void
  /** Keep the thread in the chosen project's knowledge, with a story when `story`. */
  save: (action: SlackThreadAction) => void
  /** Open the story made, where the app can show it. */
  openStory?: (projectId: string, storyId: string) => void
}

/**
 * A Slack thread brought into one of the group's projects: the link starts
 * from the watched thread when that is a message's, the project from the
 * group's first; read through the connection Settings shows.
 */
export function useSlackThreadKnowledge(
  groupId: string,
  connection: SlackConnectionView,
  watchedPermalink: string | undefined,
): UseSlackThreadKnowledge {
  const { groups } = useProjectsGroups()
  const { projects } = useProjects()
  const onOpen = useReferenceRendering()?.onOpen
  const store = useMemo(() => new SlackThreadKnowledgeStore(groupId), [groupId])
  const state = useSyncExternalStore(store.subscribe, store.getState, store.getState)
  const [typed, setLink] = useState<string | undefined>(undefined)
  const [projectId, setProjectId] = useState<string | undefined>(undefined)

  const groupProjects = groups.find((g) => g.id === groupId)?.projects
  const choices = useMemo(
    () => slackThreadProjects(groupProjects, projects),
    [groupProjects, projects],
  )
  const link = typed ?? slackThreadStartLink(watchedPermalink)
  const view = useMemo(
    () => slackThreadKnowledgeView({ link, projectId, projects: choices, state, connection }),
    [link, projectId, choices, state, connection],
  )

  const { projectId: chosen, canSave } = view
  const connectionId = connection.kind === 'not-connected' ? undefined : connection.connectionId
  const save = useCallback(
    (action: SlackThreadAction) => {
      if (!chosen || !canSave) return
      void store.save({
        permalink: link,
        projectId: chosen,
        action,
        ...(connectionId ? { connectionId } : {}),
      })
    },
    [store, link, chosen, canSave, connectionId],
  )
  const openStory = useMemo(
    () =>
      onOpen
        ? (story: string, id: string) => onOpen({ kind: 'story', projectId: story, storyId: id })
        : undefined,
    [onOpen],
  )

  return { view, setLink, setProjectId, save, ...(openStory ? { openStory } : {}) }
}
