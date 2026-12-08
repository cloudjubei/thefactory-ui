import { useCallback } from 'react'
import { startStoryReadinessChat } from '../api/generated'
import { extractErrorMessage } from '../api/errorMessage'
import { STORY_READINESS_COPY } from '../utils/storyReadinessViewConstants'
import type { StoryReadinessFixHandlers } from '../utils/storyReadinessViewTypes'

/**
 * "Fix these" on a story's readiness badge: the story's chat shown opening at
 * once, then its agent started on what the story lacks; a refusal handed to
 * `onError` to tell the person.
 */
export function useStoryReadinessFix(
  projectId: string,
  storyId: string,
  { onOpen, onError }: StoryReadinessFixHandlers,
): () => void {
  return useCallback(() => {
    onOpen()
    startStoryReadinessChat({ path: { projectId, storyId }, throwOnError: true }).catch(
      (err: unknown) => onError(extractErrorMessage(err, STORY_READINESS_COPY.fixFailed)),
    )
  }, [projectId, storyId, onOpen, onError])
}
