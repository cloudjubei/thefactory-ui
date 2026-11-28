import { useCallback } from 'react'
import { groupStoryPromptOf } from 'thefactory-tools/utils'
import type { PromptGroupStory } from 'thefactory-tools/types'
import { useGroupStories } from './useGroupStories'

/**
 * How a chat's prompt finds its group story, for `buildChatPromptVariables`:
 * the one a group story's chat is about, as its page shows it — the same the
 * host fills a sent turn's prompt with. Reads nothing for any other chat.
 */
export function useGroupStoryPromptLookup(
  context: { groupId?: string; groupStoryId?: string } | undefined,
): (groupStoryId: string) => (PromptGroupStory & { id: string }) | undefined {
  const groupStoryId = context?.groupStoryId
  const { stories } = useGroupStories(groupStoryId ? context?.groupId : undefined)
  return useCallback(
    (id: string) => {
      const story = stories.find((s) => s.id === id)
      return story ? { ...groupStoryPromptOf(story), id: story.id } : undefined
    },
    [stories],
  )
}
