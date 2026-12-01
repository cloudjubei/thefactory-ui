import { LAUNCH_GROUP_STORY_COPY } from './launchGroupStoryConstants'
import type { LaunchGroupStoryOption } from './launchGroupStoryTypes'
import type { GroupStoryView } from './groupStoryTypes'

/** The group stories a group's launch can run its legs from: those with parts, as listed. Pure. */
export function launchGroupStoryOptions(
  stories: ReadonlyArray<Pick<GroupStoryView, 'id' | 'title' | 'parts'>>,
): LaunchGroupStoryOption[] {
  return stories
    .filter((story) => story.parts.length > 0)
    .map((story) => ({
      id: story.id,
      label: story.title,
      detail: LAUNCH_GROUP_STORY_COPY.parts(story.parts.length),
    }))
}
