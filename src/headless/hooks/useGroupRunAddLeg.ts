import { useCallback, useMemo, useSyncExternalStore } from 'react'
import type { ProcessGroupRun } from 'thefactory-tools/types'

import { useProjects } from '../contexts/ProjectsContext'
import { useProjectsGroups } from '../contexts/ProjectsGroupsContext'
import { groupRunAddLegButton, groupRunAddLegView } from '../utils/groupRunAddLeg'
import type {
  GroupRunAddLegButtonView,
  GroupRunAddLegDraft,
  GroupRunAddLegView,
} from '../utils/groupRunAddLegTypes'
import { GroupRunAddLegStore } from './groupRunAddLegStore'

export type UseGroupRunAddLeg = {
  /** The page's button; undefined until the group run is read. */
  button: GroupRunAddLegButtonView | undefined
  /** The dialog, while it is open. */
  dialog: GroupRunAddLegView | undefined
  /** What is picked so far. */
  picked: GroupRunAddLegDraft
  open: () => void
  close: () => void
  pickProject: (projectId: string) => void
  pickStory: (storyId: string) => void
  pickAfter: (legId: string) => void
  /** Add the repo: the dialog closes at once and opens again, with why, when refused. */
  confirm: () => Promise<boolean>
}

/** "Add a repo" on a group run's page, for any project, joining the group when outside it. */
export function useGroupRunAddLeg(group: ProcessGroupRun | undefined): UseGroupRunAddLeg {
  const { projects } = useProjects()
  const { getGroupById } = useProjectsGroups()
  const store = useMemo(() => new GroupRunAddLegStore(group?.id ?? ''), [group?.id])
  const state = useSyncExternalStore(store.subscribe, store.getState, store.getState)
  const projectsGroup = group ? getGroupById(group.groupId) : undefined
  const members = projectsGroup?.projects
  const groupTitle = projectsGroup?.title ?? group?.groupId ?? ''
  const choices = useMemo(() => projects.map(({ id, title }) => ({ id, title })), [projects])

  const confirm = useCallback(
    () =>
      group
        ? store.confirm({
            groupId: group.groupId,
            ...(group.groupStoryId ? { groupStoryId: group.groupStoryId } : {}),
            members,
          })
        : Promise.resolve(false),
    [store, group, members],
  )

  return useMemo(() => {
    const projectId = state.draft.projectId
    const addingTitle = state.adding
      ? (choices.find((p) => p.id === state.adding)?.title ?? state.adding)
      : undefined
    const storiesError = projectId ? state.storiesErrors[projectId] : undefined
    return {
      button: group ? groupRunAddLegButton(group, addingTitle) : undefined,
      dialog:
        group && state.open
          ? groupRunAddLegView(
              group,
              {
                projects: choices,
                members,
                stories: projectId ? state.stories[projectId] : undefined,
                ...(storiesError ? { storiesError } : {}),
                draft: state.draft,
                ...(state.error ? { error: state.error } : {}),
              },
              groupTitle,
            )
          : undefined,
      picked: state.draft,
      open: store.open,
      close: store.close,
      pickProject: (id: string) => void store.pickProject(id),
      pickStory: store.pickStory,
      pickAfter: store.pickAfter,
      confirm,
    }
  }, [state, store, group, choices, members, groupTitle, confirm])
}
