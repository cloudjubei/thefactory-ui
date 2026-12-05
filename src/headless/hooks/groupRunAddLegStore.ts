import { extractErrorMessage } from '../api/errorMessage'
import {
  addGroupRunLeg,
  readProjectStories,
  startStoryFromGroupStory,
} from '../api/groupRunAddLegApi'
import { groupRunAddLegBody } from '../utils/groupRunAddLeg'
import {
  GROUP_RUN_ADD_LEG_FROM_GROUP_STORY,
  GROUP_RUN_ADD_LEG_TEXT,
} from '../utils/groupRunAddLegConstants'
import type { GroupRunAddLegState, GroupRunAddLegTarget } from '../utils/groupRunAddLegTypes'

const EMPTY: GroupRunAddLegState = { open: false, draft: {}, stories: {}, storiesErrors: {} }

const without = <T>(map: Readonly<Record<string, T>>, key: string): Record<string, T> => {
  const { [key]: _gone, ...rest } = map
  return rest
}

/**
 * "Add a repo" on one group run's page: what the person picked, each picked
 * project's stories read once, and the add itself — shown at once, the dialog
 * closed while it goes, and opened again with why, all picked kept, when it is
 * refused.
 */
export class GroupRunAddLegStore {
  private _state: GroupRunAddLegState = EMPTY
  private readonly _listeners = new Set<() => void>()
  private readonly _groupRunId: string

  constructor(groupRunId: string) {
    this._groupRunId = groupRunId
  }

  subscribe = (listener: () => void): (() => void) => {
    this._listeners.add(listener)
    return () => this._listeners.delete(listener)
  }

  getState = (): GroupRunAddLegState => this._state

  private _set(patch: Partial<GroupRunAddLegState>): void {
    this._state = { ...this._state, ...patch }
    for (const listener of this._listeners) listener()
  }

  open = (): void => {
    const { error: _cleared, ...rest } = this._state
    this._state = rest
    this._set({ open: true })
  }

  close = (): void => {
    const { error: _cleared, ...rest } = this._state
    this._state = rest
    this._set({ open: false, draft: {} })
  }

  /** Pick a project: its story is picked again, and its stories are read unless held. */
  pickProject = async (projectId: string): Promise<void> => {
    const { after } = this._state.draft
    this._set({ draft: { projectId, ...(after ? { after } : {}) } })
    if (this._state.stories[projectId]) return
    this._set({ storiesErrors: without(this._state.storiesErrors, projectId) })
    try {
      const stories = await readProjectStories(projectId)
      this._set({ stories: { ...this._state.stories, [projectId]: stories } })
    } catch (err) {
      this._set({
        storiesErrors: {
          ...this._state.storiesErrors,
          [projectId]: extractErrorMessage(err, GROUP_RUN_ADD_LEG_TEXT.failed),
        },
      })
    }
  }

  pickStory = (storyId: string): void => {
    this._set({ draft: { ...this._state.draft, storyId } })
  }

  pickAfter = (after: string): void => {
    this._set({ draft: { ...this._state.draft, after } })
  }

  /** Add the repo on the story picked, starting one from the group story first when that was picked. */
  confirm = async (target: GroupRunAddLegTarget): Promise<boolean> => {
    const { draft, adding } = this._state
    const { projectId } = draft
    if (adding || !projectId || !draft.storyId) return false
    const fromGroupStory = draft.storyId === GROUP_RUN_ADD_LEG_FROM_GROUP_STORY
    if (fromGroupStory && !target.groupStoryId) return false
    const { error: _cleared, ...rest } = this._state
    this._state = rest
    this._set({ open: false, adding: projectId })
    let storyId = draft.storyId
    try {
      if (fromGroupStory) {
        const story = await startStoryFromGroupStory(
          projectId,
          target.groupId,
          target.groupStoryId!,
        )
        storyId = story.id
        this._set({
          draft: { ...this._state.draft, storyId },
          stories: {
            ...this._state.stories,
            [projectId]: [...(this._state.stories[projectId] ?? []), story],
          },
        })
      }
      await addGroupRunLeg(
        this._groupRunId,
        groupRunAddLegBody({ ...draft, projectId, storyId }, target.members),
      )
      const { adding: _done, ...after } = this._state
      this._state = after
      this._set({ draft: {} })
      return true
    } catch (err) {
      const { adding: _done, ...after } = this._state
      this._state = after
      this._set({ open: true, error: extractErrorMessage(err, GROUP_RUN_ADD_LEG_TEXT.failed) })
      return false
    }
  }
}
