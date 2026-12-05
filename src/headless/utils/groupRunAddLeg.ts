import type { ProcessGroupRun } from 'thefactory-tools/types'
import { processGroupAddLegClosed, storyOpenFeatures } from 'thefactory-tools/utils'

import type { AddProcessGroupLegData, Story } from '../api/generated'
import {
  GROUP_RUN_ADD_LEG_FROM_GROUP_STORY,
  GROUP_RUN_ADD_LEG_NO_AFTER,
  GROUP_RUN_ADD_LEG_TEXT,
} from './groupRunAddLegConstants'
import type {
  GroupRunAddLegButtonView,
  GroupRunAddLegDraft,
  GroupRunAddLegInput,
  GroupRunAddLegOption,
  GroupRunAddLegStoryInput,
  GroupRunAddLegView,
} from './groupRunAddLegTypes'

/**
 * The group run page's "Add a repo": off, with the run's own reason, while it
 * takes no repo; saying so while one is being added. Pure.
 */
export function groupRunAddLegButton(
  group: ProcessGroupRun,
  addingTitle: string | undefined,
): GroupRunAddLegButtonView {
  const closed = processGroupAddLegClosed(group)
  return {
    label: GROUP_RUN_ADD_LEG_TEXT.button,
    ...(closed ? { closed } : {}),
    ...(addingTitle ? { adding: GROUP_RUN_ADD_LEG_TEXT.adding(addingTitle) } : {}),
  }
}

const titleOf = (input: GroupRunAddLegInput, projectId: string): string =>
  input.projects.find((p) => p.id === projectId)?.title ?? projectId

/** The picked project's stories a leg could work on: work left, and not a leg of this run already. */
function storiesToOffer(group: ProcessGroupRun, input: GroupRunAddLegInput): Story[] {
  const { projectId } = input.draft
  return (input.stories ?? []).filter(
    (story) =>
      storyOpenFeatures(story).length > 0 &&
      !group.legs.some((leg) => leg.projectId === projectId && leg.storyId === story.id),
  )
}

function storiesNote(
  group: ProcessGroupRun,
  input: GroupRunAddLegInput,
  offered: readonly Story[],
): string | undefined {
  if (!input.draft.projectId) return undefined
  if (input.storiesError) return input.storiesError
  if (!input.stories) return GROUP_RUN_ADD_LEG_TEXT.storiesLoading
  if (offered.length > 0) return undefined
  return group.groupStoryId
    ? GROUP_RUN_ADD_LEG_TEXT.storiesNone
    : GROUP_RUN_ADD_LEG_TEXT.storiesNoneNoGroupStory
}

const legLabel = (input: GroupRunAddLegInput, leg: ProcessGroupRun['legs'][number]): string =>
  `${titleOf(input, leg.projectId)} · ${leg.title}`

/**
 * "Add a repo" as the dialog draws it: every project — one outside the run's
 * group marked as joining it — then that project's stories with work left,
 * not one the run already has, or one started from the group story when the
 * run has one, then the leg it starts after, and what adding it does. Pure.
 */
export function groupRunAddLegView(
  group: ProcessGroupRun,
  input: GroupRunAddLegInput,
  groupTitle: string,
): GroupRunAddLegView {
  const { draft, members } = input
  const outside = (id: string) => members !== undefined && !members.includes(id)
  const projects: GroupRunAddLegOption[] = input.projects.map(({ id, title }) => ({
    value: id,
    label: title,
    ...(outside(id) ? { hint: GROUP_RUN_ADD_LEG_TEXT.joins(groupTitle) } : {}),
  }))
  const offered = draft.projectId ? storiesToOffer(group, input) : []
  const stories: GroupRunAddLegOption[] = [
    ...offered.map((story) => ({ value: story.id, label: story.title })),
    ...(draft.projectId && input.stories && group.groupStoryId
      ? [
          {
            value: GROUP_RUN_ADD_LEG_FROM_GROUP_STORY,
            label: GROUP_RUN_ADD_LEG_TEXT.fromGroupStory,
          },
        ]
      : []),
  ]
  const note = storiesNote(group, input, offered)
  const after: GroupRunAddLegOption[] = [
    { value: GROUP_RUN_ADD_LEG_NO_AFTER, label: GROUP_RUN_ADD_LEG_TEXT.afterNone },
    ...group.legs.map((leg) => ({ value: leg.id, label: legLabel(input, leg) })),
  ]
  const picked = stories.some((s) => s.value === draft.storyId) ? draft.storyId : undefined
  const afterLeg = group.legs.find((leg) => leg.id === draft.after)
  const summary =
    draft.projectId && picked
      ? GROUP_RUN_ADD_LEG_TEXT.summary({
          projectTitle: titleOf(input, draft.projectId),
          ...(picked !== GROUP_RUN_ADD_LEG_FROM_GROUP_STORY
            ? { storyTitle: offered.find((s) => s.id === picked)?.title ?? picked }
            : {}),
          ...(outside(draft.projectId) ? { joins: groupTitle } : {}),
          ...(afterLeg ? { after: legLabel(input, afterLeg) } : {}),
        })
      : undefined
  return {
    title: GROUP_RUN_ADD_LEG_TEXT.title,
    projectLabel: GROUP_RUN_ADD_LEG_TEXT.project,
    projects,
    storyLabel: GROUP_RUN_ADD_LEG_TEXT.story,
    stories,
    ...(note ? { storiesNote: note } : {}),
    afterLabel: GROUP_RUN_ADD_LEG_TEXT.after,
    after,
    ...(summary ? { summary } : {}),
    confirm: GROUP_RUN_ADD_LEG_TEXT.confirm,
    cancel: GROUP_RUN_ADD_LEG_TEXT.cancel,
    canConfirm: summary !== undefined,
    ...(input.error ? { error: input.error } : {}),
  }
}

/** The add-leg route's body for a story picked or made: a repo outside the group joins it. Pure. */
export function groupRunAddLegBody(
  draft: Required<Pick<GroupRunAddLegDraft, 'projectId' | 'storyId'>> & GroupRunAddLegDraft,
  members: readonly string[] | undefined,
): AddProcessGroupLegData['body'] {
  return {
    projectId: draft.projectId,
    storyId: draft.storyId,
    dependsOn: draft.after && draft.after !== GROUP_RUN_ADD_LEG_NO_AFTER ? [draft.after] : [],
    joinGroup: members !== undefined && !members.includes(draft.projectId),
  }
}

/** A story started in a repo from the group story: its title and description, and a line back to it. Pure. */
export function groupRunAddLegStoryInput(groupStory: {
  title: string
  description: string
}): GroupRunAddLegStoryInput {
  const back = GROUP_RUN_ADD_LEG_TEXT.partOf(groupStory.title)
  return {
    title: groupStory.title,
    description: groupStory.description.trim() ? `${groupStory.description}\n\n${back}` : back,
  }
}
