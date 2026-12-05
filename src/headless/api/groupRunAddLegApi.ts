import type { ProcessGroupRun } from 'thefactory-tools/types'

import { groupRunAddLegStoryInput } from '../utils/groupRunAddLeg'
import {
  addProcessGroupLeg,
  createFeature,
  createStory,
  getGroupStory,
  listStories,
  type AddProcessGroupLegData,
  type Story,
} from './generated'

/** A project's stories, to pick the new leg's from. */
export async function readProjectStories(projectId: string): Promise<Story[]> {
  const { data } = await listStories({ path: { projectId }, throwOnError: true })
  return data
}

/**
 * Start a story in a project from the group story: its title and description,
 * a line back to it, and one feature carrying the same, so a run has work to do.
 */
export async function startStoryFromGroupStory(
  projectId: string,
  groupId: string,
  groupStoryId: string,
): Promise<Story> {
  const { data: groupStory } = await getGroupStory({
    path: { groupId, groupStoryId },
    throwOnError: true,
  })
  const input = groupRunAddLegStoryInput(groupStory)
  const { data: story } = await createStory({
    path: { projectId },
    body: input,
    throwOnError: true,
  })
  const { data: withFeature } = await createFeature({
    path: { projectId, storyId: story.id },
    body: {
      title: input.title,
      description: groupStory.description.trim() || input.title,
      context: [],
    },
    throwOnError: true,
  })
  return withFeature as Story
}

/** Add a repo to a group run still going. */
export async function addGroupRunLeg(
  groupRunId: string,
  body: AddProcessGroupLegData['body'],
): Promise<ProcessGroupRun> {
  const { data } = await addProcessGroupLeg({ path: { groupRunId }, body, throwOnError: true })
  return data as unknown as ProcessGroupRun
}
